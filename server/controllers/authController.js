import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Society from '../models/Society.js';
import crypto from 'crypto';
import { sendMail } from '../utils/mailer.js';
import { resetEmail } from '../utils/emailTemplates.js';

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  program: u.program,
  batch: u.batch,
  societyName: u.societyName,
});

export const register = async (req, res) => {
  try {
    const { name, email, password, program, batch, role, societyName, societyDescription, contactEmail } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    if (await User.findOne({ email: email.toLowerCase().trim() })) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    // Admins can never self-register. Only student or organizer is allowed.
    const safeRole = role === 'organizer' ? 'organizer' : 'student';
    const socName = String(societyName || '').trim();
    if (safeRole === 'organizer') {
      if (!socName) return res.status(400).json({ message: 'Society name is required for organizers.' });
      const taken = await Society.findOne({ name: socName }).collation({ locale: 'en', strength: 2 });
      if (taken) return res.status(409).json({ message: 'A society with this name already exists.' });
    }

    const user = await User.create({
      name, email, password, program, batch, role: safeRole,
      societyName: safeRole === 'organizer' ? socName : undefined,
    });

    if (safeRole === 'organizer') {
      try {
        await Society.create({
          name: socName,
          description: String(societyDescription || '').trim(),
          contactEmail: String(contactEmail || email).trim(),
          owner: user._id,
        });
      } catch (err) {
        await user.deleteOne(); // do not leave an organizer without a society
        throw err;
      }
    }

    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};


export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.active === false) {
  return res.status(403).json({ message: 'This account has been deactivated. Contact student affairs.' });
  }

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

export const getMe = (req, res) => {
  res.json({ user: publicUser(req.user) });
};

// POST /api/auth/forgot   { email }
// Always answers the same way, so nobody can use it to find out which emails have accounts
export const forgotPassword = async (req, res) => {
  const generic = { message: 'If that email has an account, a reset link has been sent.' };
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ message: 'Please enter your email.' });

    const user = await User.findOne({ email });
    if (user && user.active !== false) {
      const token = crypto.randomBytes(32).toString('hex');
      // Only a hash is stored, so a database leak does not expose working reset links
      await User.updateOne({ _id: user._id }, {
        resetTokenHash: crypto.createHash('sha256').update(token).digest('hex'),
        resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000),
      });
      const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${token}`;
      sendMail({ to: user.email, ...resetEmail({ name: user.name, link }) });
    }
    res.json(generic);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// POST /api/auth/reset/:token   { password }
export const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    const hash = crypto.createHash('sha256').update(String(req.params.token)).digest('hex');
    const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } });
    if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });

    user.password = password; // the pre-save hook hashes it
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();
    res.json({ message: 'Password updated. You can now log in.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// PUT /api/auth/profile   { name, program, batch }
export const updateProfile = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) return res.status(400).json({ message: 'Name is required.' });
    const user = await User.findById(req.user._id);
    user.name = name;
    user.program = String(req.body.program || '').trim();
    user.batch = String(req.body.batch || '').trim();
    await user.save();
    res.json({ user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// PUT /api/auth/password   { currentPassword, newPassword }
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Enter your current and new password.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }
    const user = await User.findById(req.user._id); // includes the password hash
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// GET /api/auth/reset/:token: lets the page check a link before showing the form
export const checkResetToken = async (req, res) => {
  try {
    const hash = crypto.createHash('sha256').update(String(req.params.token)).digest('hex');
    const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } }).select('_id');
    if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
    res.json({ valid: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};