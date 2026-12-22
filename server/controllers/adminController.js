import mongoose from 'mongoose';
import User from '../models/User.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Society from '../models/Society.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/admin/stats
export const getStats = async (req, res) => {
  try {
    const now = new Date();
    const [students, organizers, societies, pending, events, upcoming, registrations, attended] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'organizer' }),
      Society.countDocuments({ status: 'approved' }),
      Society.countDocuments({ status: 'pending' }),
      Event.countDocuments({ status: 'active' }),
      Event.countDocuments({ status: 'active', date: { $gte: now } }),
      Registration.countDocuments({ status: { $ne: 'cancelled' } }),
      Registration.countDocuments({ status: 'attended' }),
    ]);

    // Top 5 events by registrations
    const popular = await Event.find({ status: 'active' })
      .sort({ registeredCount: -1 }).limit(5).select('title society registeredCount capacity');

    res.json({
      students, organizers, societies, pendingSocieties: pending, events, upcomingEvents: upcoming,
      registrations, attended,
      attendanceRate: registrations ? Math.round((attended / registrations) * 100) : 0,
      popular,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/admin/users?search=
export const listUsers = async (req, res) => {
  try {
    const filter = {};
    const q = String(req.query.search || '').trim();
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).limit(200);
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// PATCH /api/admin/users/:id/active   { active: true | false }
export const setUserActive = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'User not found.' });
    if (typeof req.body.active !== 'boolean') {
      return res.status(400).json({ message: 'active must be true or false.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Admin accounts cannot be deactivated.' });

    user.active = req.body.active;
    await user.save();
    res.json({ _id: user._id, active: user.active });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/admin/events?search=   (all events, any status or date)
export const listAllEvents = async (req, res) => {
  try {
    const filter = {};
    const q = String(req.query.search || '').trim();
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: rx }, { society: rx }, { venue: rx }];
    }
    res.json(await Event.find(filter).sort({ date: -1 }).limit(200));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};