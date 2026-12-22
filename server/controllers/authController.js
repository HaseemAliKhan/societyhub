import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Society from '../models/Society.js';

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