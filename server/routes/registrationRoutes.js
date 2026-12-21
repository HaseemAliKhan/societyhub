import express from 'express';
import {
  registerForEvent, getMyTickets, cancelRegistration, checkIn, getAttendees, manualCheckIn,
} from '../controllers/registrationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
const studentOnly = [protect, authorize('student')];
const organizerOnly = [protect, authorize('organizer', 'admin')];

router.get('/mine', ...studentOnly, getMyTickets);
router.get('/event/:eventId', ...organizerOnly, getAttendees);
router.post('/checkin', ...organizerOnly, checkIn); // must stay above '/:eventId'
router.patch('/:id/cancel', ...studentOnly, cancelRegistration);
router.patch('/:id/checkin', ...organizerOnly, manualCheckIn);
router.post('/:eventId', ...studentOnly, registerForEvent);

export default router;