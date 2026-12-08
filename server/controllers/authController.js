import jwt from 'jsonwebtoken';
import User from '../models/User.js';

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
    const { name, email, password, program, batch, role, societyName } = req.body;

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
    if (safeRole === 'organizer' && !societyName) {
      return res.status(400).json({ message: 'Society name is required for organizers.' });
    }

    const user = await User.create({
      name, email, password, program, batch, role: safeRole,
      societyName: safeRole === 'organizer' ? societyName : undefined,
    });

    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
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

    res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

export const getMe = (req, res) => {
  res.json({ user: publicUser(req.user) });
};