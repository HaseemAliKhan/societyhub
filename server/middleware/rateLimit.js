import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message, extra = {}) =>
  rateLimit({ windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: { message }, ...extra });

const MIN = 60 * 1000;

export const apiLimiter = make(15 * MIN, 600, 'Too many requests. Please slow down.');
// Only failed logins count, so normal users are never blocked
export const loginLimiter = make(15 * MIN, 10, 'Too many login attempts. Try again in 15 minutes.', { skipSuccessfulRequests: true });
export const registerLimiter = make(60 * MIN, 20, 'Too many accounts created from this network. Try again later.');
export const resetLimiter = make(60 * MIN, 8, 'Too many reset requests. Try again in an hour.');