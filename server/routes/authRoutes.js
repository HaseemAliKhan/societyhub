import express from 'express';
import {
  register, login, getMe, forgotPassword, resetPassword, checkResetToken, updateProfile, changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { loginLimiter, registerLimiter, resetLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.post('/forgot', resetLimiter, forgotPassword);
router.post('/reset/:token', resetLimiter, resetPassword);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, changePassword);
router.get('/reset/:token', checkResetToken);


export default router;