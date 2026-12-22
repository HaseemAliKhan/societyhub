import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Society from '../models/Society.js';

// Only these fields can be set by the client (registeredCount and createdBy are protected)
const EDITABLE = ['title', 'description', 'category', 'date', 'venue', 'capacity', 'registrationDeadline', 'posterUrl', 'status'];

const pick = (obj, keys) =>
  keys.reduce((acc, k) => (obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc), {});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const parseDate = (v) => {
  const d = new Date(String(v));
  return isNaN(d) ? null : d;
};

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

// GET /api/events?search=ai&category=Tech&society=acm&from=2026-12-10&to=2026-12-31&sort=popular&page=1&limit=12
export const getEvents = async (req, res) => {
  try {
    const { search, category, society, from, to, sort, page, limit } = req.query;

    const filter = { status: 'active' };

    // Upcoming events only, unless a start date is given
    const fromDate = from ? parseDate(from) : new Date();
    filter.date = { $gte: fromDate || new Date() };
    if (to) {
      const toDate = parseDate(to);
      if (toDate) filter.date.$lte = toDate;
    }

    if (category && category !== 'All') filter.category = String(category);
    if (society) filter.society = new RegExp(escapeRegex(String(society)), 'i');

    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ title: rx }, { society: rx }, { venue: rx }];
    }

    const sorts = {
      date: { date: 1 },
      newest: { createdAt: -1 },
      popular: { registeredCount: -1 },
    };
    const sortBy = sorts[sort] || sorts.date;

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 12));

    const [events, total] = await Promise.all([
      Event.find(filter).sort(sortBy).skip((pageNum - 1) * limitNum).limit(limitNum),
      Event.countDocuments(filter),
    ]);

    res.json({ events, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (err) {
    handleError(err, res);
  }
};

export const getCategories = (req, res) => {
  res.json(Event.schema.path('category').enumValues);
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
    let society = req.body.society;
    if (req.user.role === 'organizer') {
      const soc = await Society.findOne({ owner: req.user._id });
      if (!soc || soc.status !== 'approved') {
        return res.status(403).json({ message: 'Your society must be approved by an admin before you can post events.' });
      }
      society = soc.name;
    }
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

    if (updates.date !== undefined && new Date(updates.date).getTime() !== event.date.getTime()) {
  event.reminderSent = false;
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
    await Registration.deleteMany({ event: event._id });
    await event.deleteOne();
    res.json({ message: 'Event deleted.' });
  } catch (err) {
    handleError(err, res);
  }
};