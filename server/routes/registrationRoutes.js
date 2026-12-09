import express from 'express';
import { registerForEvent, getMyTickets, cancelRegistration } from '../controllers/registrationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
const studentOnly = [protect, authorize('student')];

router.get('/mine', ...studentOnly, getMyTickets);
router.patch('/:id/cancel', ...studentOnly, cancelRegistration);
router.post('/:eventId', ...studentOnly, registerForEvent);

export default router;