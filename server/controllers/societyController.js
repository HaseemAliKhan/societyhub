import mongoose from 'mongoose';
import Society from '../models/Society.js';
import Event from '../models/Event.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isHttpUrl = (v) => /^https?:\/\/\S+$/i.test(v); // blocks javascript: and data: URLs

const handleError = (err, res) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(' ') });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error. Please try again.' });
};

// GET /api/societies?search=   (public, approved only)
export const listSocieties = async (req, res) => {
  try {
    const filter = { status: 'approved' };
    if (req.query.search && String(req.query.search).trim()) {
      filter.name = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    }
    const societies = await Society.find(filter).sort({ name: 1 }).select('-owner -rejectionReason');
    const counts = await Event.aggregate([
      { $match: { status: 'active', date: { $gte: new Date() } } },
      { $group: { _id: '$society', n: { $sum: 1 } } },
    ]);
    const byName = Object.fromEntries(counts.map((c) => [c._id, c.n]));
    res.json(societies.map((s) => ({ ...s.toObject(), upcomingCount: byName[s.name] || 0 })));
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/societies/:id   (public, approved only) with its events
export const getSociety = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Society not found.' });
    const society = await Society.findOne({ _id: req.params.id, status: 'approved' }).select('-owner -rejectionReason');
    if (!society) return res.status(404).json({ message: 'Society not found.' });

    const now = new Date();
    const [upcoming, past] = await Promise.all([
      Event.find({ society: society.name, status: 'active', date: { $gte: now } }).sort({ date: 1 }),
      Event.find({ society: society.name, status: 'active', date: { $lt: now } }).sort({ date: -1 }).limit(10),
    ]);
    res.json({ society, upcoming, past });
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/societies/mine   (organizer): the organizer's own society and its status
export const getMySociety = async (req, res) => {
  try {
    res.json(await Society.findOne({ owner: req.user._id }));
  } catch (err) {
    handleError(err, res);
  }
};

// PUT /api/societies/mine   (organizer): edit details; a rejected society goes back to pending
export const updateMySociety = async (req, res) => {
  try {
    const society = await Society.findOne({ owner: req.user._id });
    if (!society) return res.status(404).json({ message: 'Society not found.' });

    const { description, contactEmail, logoUrl } = req.body;
    if (logoUrl && !isHttpUrl(String(logoUrl).trim())) {
      return res.status(400).json({ message: 'Logo must be a link starting with http:// or https://.' });
    }
    if (description !== undefined) society.description = String(description).trim();
    if (contactEmail !== undefined) society.contactEmail = String(contactEmail).trim();
    if (logoUrl !== undefined) society.logoUrl = String(logoUrl).trim();

    if (society.status === 'rejected') {
      society.status = 'pending';
      society.rejectionReason = undefined;
    }
    await society.save();
    res.json(society);
  } catch (err) {
    handleError(err, res);
  }
};

// GET /api/societies/admin/all?status=pending   (admin)
export const adminListSocieties = async (req, res) => {
  try {
    const filter = ['pending', 'approved', 'rejected'].includes(req.query.status) ? { status: req.query.status } : {};
    const societies = await Society.find(filter).sort({ createdAt: -1 }).populate('owner', 'name email');
    res.json(societies);
  } catch (err) {
    handleError(err, res);
  }
};

// PATCH /api/societies/:id/review   { decision: 'approved' | 'rejected', reason }   (admin)
export const reviewSociety = async (req, res) => {
  try {
    const { decision, reason } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: 'Decision must be approved or rejected.' });
    }
    if (decision === 'rejected' && !String(reason || '').trim()) {
      return res.status(400).json({ message: 'Please give a reason for rejecting.' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Society not found.' });

    const society = await Society.findById(req.params.id);
    if (!society) return res.status(404).json({ message: 'Society not found.' });

    society.status = decision;
    society.rejectionReason = decision === 'rejected' ? String(reason).trim() : undefined;
    society.reviewedAt = new Date();
    await society.save();
    res.json(society);
  } catch (err) {
    handleError(err, res);
  }
};