import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Society from '../models/Society.js';
import Poster from '../models/Poster.js';


// Only these fields can be set by the client (registeredCount and createdBy are protected)
const EDITABLE = ['title', 'description', 'category', 'date', 'venue', 'capacity', 'registrationDeadline', 'status'];

const pick = (obj, keys) =>
  keys.reduce((acc, k) => (obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc), {});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const parseDate = (v) => {
  const d = new Date(String(v));
  return isNaN(d) ? null : d;
};

// Returns an error message, or null when the input is fine
const validateEvent = (data, current, isNew) => {
  const text = (v) => String(v ?? '').trim();
  if (data.title !== undefined && (!text(data.title) || text(data.title).length > 120)) {
    return 'Title is required and must be 120 characters or fewer.';
  }
  if (data.description !== undefined && (!text(data.description) || text(data.description).length > 2000)) {
    return 'Description is required and must be 2000 characters or fewer.';
  }
  if (data.venue !== undefined && (!text(data.venue) || text(data.venue).length > 120)) {
    return 'Venue is required and must be 120 characters or fewer.';
  }
  if (data.capacity !== undefined) {
    const c = Number(data.capacity);
    if (!Number.isInteger(c) || c < 1 || c > 5000) return 'Capacity must be a whole number between 1 and 5000.';
  }
  if (data.date !== undefined) {
    const d = parseDate(data.date);
    if (!d) return 'Enter a valid event date.';
    if (isNew && d < new Date()) return 'The event date must be in the future.';
  }
  if (data.registrationDeadline) {
    const dl = parseDate(data.registrationDeadline);
    if (!dl) return 'Enter a valid registration deadline.';
    const when = data.date !== undefined ? parseDate(data.date) : current.date;
    if (when && dl > when) return 'The registration deadline must be before the event starts.';
  }
  return null;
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
      const toDate = parseDate(/^\d{4}-\d{2}-\d{2}$/.test(String(to)) ? `${to}T23:59:59` : to);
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
    const problem = validateEvent(data, {}, true);
    if (problem) return res.status(400).json({ message: problem });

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
    const problem = validateEvent(updates, event, false);
    if (problem) return res.status(400).json({ message: problem });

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
    await Poster.deleteMany({ event: event._id });
    await event.deleteOne();
    res.json({ message: 'Event deleted.' });
  } catch (err) {
    handleError(err, res);
  }
};

// Check the real file type from its first bytes. The filename and the browser's claim can be faked.
const detectType = (buf) => {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null; // SVG and everything else is refused, because SVG can carry scripts
};

// POST /api/events/:id/poster   (multipart field "poster"; owner or admin)
export const uploadEventPoster = async (req, res) => {
  try {
    const event = await findOwnedEvent(req, res);
    if (!event) return;
    if (!req.file) return res.status(400).json({ message: 'Choose an image to upload.' });

    const contentType = detectType(req.file.buffer);
    if (!contentType) return res.status(400).json({ message: 'Only JPEG, PNG or WebP images are allowed.' });

    await Poster.deleteMany({ event: event._id }); // one poster per event
    const poster = await Poster.create({ event: event._id, data: req.file.buffer, contentType });
    event.posterUrl = `/api/posters/${poster._id}`;
    await event.save();
    res.json(event);
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/posters/:id   (public)
export const getPoster = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
    const poster = await Poster.findById(req.params.id);
    if (!poster) return res.status(404).end();
    res.set({
      'Content-Type': poster.contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=86400', // a new upload gets a new id, so caching is safe
    });
    res.send(poster.data);
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/events/mine/summary   (organizer/admin): registrations vs attendance per own event
export const getOrganizerSummary = async (req, res) => {
  try {
    const events = await Event.find({ createdBy: req.user._id }).sort({ date: -1 });
    const rows = await Registration.aggregate([
      { $match: { event: { $in: events.map((e) => e._id) }, status: { $ne: 'cancelled' } } },
      { $group: {
        _id: '$event',
        registered: { $sum: 1 },
        attended: { $sum: { $cond: [{ $eq: ['$status', 'attended'] }, 1, 0] } },
      } },
    ]);
    const byId = Object.fromEntries(rows.map((r) => [String(r._id), r]));

    const items = events.map((e) => ({
      _id: e._id, title: e.title, date: e.date, capacity: e.capacity,
      registered: byId[String(e._id)]?.registered || 0,
      attended: byId[String(e._id)]?.attended || 0,
    }));
    const registered = items.reduce((n, i) => n + i.registered, 0);
    const attended = items.reduce((n, i) => n + i.attended, 0);

    res.json({
      items,
      totals: {
        events: items.length, registered, attended,
        attendanceRate: registered ? Math.round((attended / registered) * 100) : 0,
      },
    });
  } catch (err) {
    handleError(err, res);
  }
};