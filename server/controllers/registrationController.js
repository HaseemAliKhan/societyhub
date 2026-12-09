import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration, { generateTicketCode } from '../models/Registration.js';
import QRCode from 'qrcode';

// POST /api/registrations/:eventId   (students only)
export const registerForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const event = await Event.findById(eventId);
    if (!event || event.status !== 'active') {
      return res.status(404).json({ message: 'Event not found.' });
    }

    const now = new Date();
    if (event.date < now) {
      return res.status(400).json({ message: 'This event has already taken place.' });
    }
    if (event.registrationDeadline && event.registrationDeadline < now) {
      return res.status(400).json({ message: 'Registration for this event has closed.' });
    }

    // Duplicate check (a cancelled registration can be re-activated)
    const existing = await Registration.findOne({ user: req.user._id, event: event._id });
    if (existing && existing.status !== 'cancelled') {
      return res.status(409).json({ message: 'You are already registered for this event.' });
    }

    // Seat limit: one atomic update, so two students can never take the last seat together
    const seat = await Event.findOneAndUpdate(
      { _id: event._id, $expr: { $lt: ['$registeredCount', '$capacity'] } },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );
    if (!seat) {
      return res.status(409).json({ message: 'Sorry, this event is full.' });
    }

    try {
      let registration;
      if (existing) {
        existing.status = 'confirmed';
        existing.ticketCode = generateTicketCode(); // fresh ticket after cancelling
        existing.cancelledAt = undefined;
        registration = await existing.save();
      } else {
        registration = await Registration.create({ user: req.user._id, event: event._id });
      }
      await registration.populate('event', 'title date venue society');
      res.status(201).json(registration);
    } catch (err) {
      // Give the seat back if the registration could not be saved
      await Event.updateOne({ _id: event._id }, { $inc: { registeredCount: -1 } });
      if (err.code === 11000) {
        return res.status(409).json({ message: 'You are already registered for this event.' });
      }
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/registrations/mine   (students only)
export const getMyTickets = async (req, res) => {
  try {
    const regs = await Registration.find({ user: req.user._id })
      .populate('event', 'title date venue society category')
      .sort({ createdAt: -1 });

    // Attach a QR image (data URL) for each ticket. The QR encodes the secret ticket code.
    const tickets = await Promise.all(
      regs.map(async (r) => ({
        ...r.toObject({ virtuals: true }),
        qr: r.status === 'cancelled' ? null : await QRCode.toDataURL(r.ticketCode, { margin: 1, width: 240 }),
      }))
    );
    res.json(tickets);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// PATCH /api/registrations/:id/cancel   (students only, own tickets only)
export const cancelRegistration = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }
    const reg = await Registration.findOne({ _id: req.params.id, user: req.user._id }).populate('event', 'date');
    if (!reg) return res.status(404).json({ message: 'Ticket not found.' });

    if (reg.status !== 'confirmed') {
      return res.status(400).json({ message: 'Only confirmed tickets can be cancelled.' });
    }
    if (reg.event.date < new Date()) {
      return res.status(400).json({ message: 'This event has already taken place.' });
    }

    reg.status = 'cancelled';
    reg.cancelledAt = new Date();
    await reg.save();

    // Free the seat
    await Event.updateOne({ _id: reg.event._id, registeredCount: { $gt: 0 } }, { $inc: { registeredCount: -1 } });

    res.json({ message: 'Registration cancelled.', id: reg._id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};