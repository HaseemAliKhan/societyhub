import mongoose from 'mongoose';
import Event from '../models/Event.js';

// Only these fields can be set by the client (registeredCount and createdBy are protected)
const EDITABLE = ['title', 'description', 'category', 'date', 'venue', 'capacity', 'registrationDeadline', 'posterUrl', 'status'];

const pick = (obj, keys) =>
  keys.reduce((acc, k) => (obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc), {});

const handleError = (err, res) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(' ') });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error. Please try again.' });
};

// Loads an event and checks that the logged-in user owns it (admins can manage any)
const findOwnedEvent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Event not found.' });
    return null;
  }
  const event = await Event.findById(req.params.id);
  if (!event) {
    res.status(404).json({ message: 'Event not found.' });
    return null;
  }
  if (!event.createdBy.equals(req.user._id) && req.user.role !== 'admin') {
    res.status(403).json({ message: 'You can only manage your own events.' });
    return null;
  }
  return event;
};

export const getEvents = async (req, res) => {
  try {
    const events = await Event.find({ status: 'active' }).sort({ date: 1 });
    res.json(events);
  } catch (err) {
    handleError(err, res);
  }
};

export const getMyEvents = async (req, res) => {
  try {
    const events = await Event.find({ createdBy: req.user._id }).sort({ date: -1 });
    res.json(events);
  } catch (err) {
    handleError(err, res);
  }
};

export const getEvent = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Event not found.' });
    }
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found.' });
    res.json(event);
  } catch (err) {
    handleError(err, res);
  }
};

export const createEvent = async (req, res) => {
  try {
    const society = req.user.societyName || req.body.society;
    if (!society) return res.status(400).json({ message: 'Society name is required.' });

    const data = pick(req.body, EDITABLE.filter((k) => k !== 'status'));
    const event = await Event.create({ ...data, society, createdBy: req.user._id });
    res.status(201).json(event);
  } catch (err) {
    handleError(err, res);
  }
};

export const updateEvent = async (req, res) => {
  try {
    const event = await findOwnedEvent(req, res);
    if (!event) return;

    const updates = pick(req.body, EDITABLE);
    if (updates.capacity !== undefined && Number(updates.capacity) < event.registeredCount) {
      return res.status(400).json({
        message: `Capacity cannot be lower than the ${event.registeredCount} students already registered.`,
      });
    }

    event.set(updates);
    await event.save();
    res.json(event);
  } catch (err) {
    handleError(err, res);
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const event = await findOwnedEvent(req, res);
    if (!event) return;
    await event.deleteOne();
    res.json({ message: 'Event deleted.' });
  } catch (err) {
    handleError(err, res);
  }
};