import express from 'express';
import { registerForEvent } from '../controllers/registrationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/:eventId', protect, authorize('student'), registerForEvent);

export default router;