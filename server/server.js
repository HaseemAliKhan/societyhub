import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import connectDB from './config/db.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { blockOperators } from './middleware/sanitize.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import societyRoutes from './routes/societyRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { getPoster } from './controllers/eventController.js';
import { startReminderJob } from './jobs/reminders.js';
import compression from 'compression';

dotenv.config();

// Refuse to start with missing or weak secrets
const missing = ['MONGO_URI', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' &&
    (process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith('change_this'))) {
  console.error('JWT_SECRET is too weak for production. Use at least 32 random characters.');
  process.exit(1);
}

connectDB();

const app = express();
// How many proxies sit in front of the API (Vercel + tunnel = 2). Used for the real client IP.
const proxyHops = Number(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? 1 : 0));
if (proxyHops > 0) app.set('trust proxy', proxyHops);

// Security headers (CSP, nosniff, frame protection, no X-Powered-By).
// Posters must stay loadable from the front-end origin, hence cross-origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());

// Only the listed front-end origins may call the API (comma-separated in CLIENT_URL)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
app.use(cors({ origin: allowedOrigins }));

app.use(express.json({ limit: '100kb' }));
app.use(blockOperators);

// Posters are many small images, so they skip the general limiter
app.get('/api/posters/:id', getPoster);
app.use('/api', apiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/societies', societyRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'SocietyHub API' });
});

app.use('/api', (req, res) => res.status(404).json({ message: 'Route not found.' }));

// Last-resort handler: clean JSON instead of an HTML stack trace
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON in request.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large.' });
  console.error(err);
  res.status(500).json({ message: 'Server error. Please try again.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startReminderJob();
});