import express from 'express';

import {
  getEvents, getMyEvents, getEvent, createEvent, updateEvent, deleteEvent, getCategories,
  uploadEventPoster, getOrganizerSummary,
} from '../controllers/eventController.js';
import { protect, authorize } from '../middleware/auth.js';
import { uploadPoster } from '../middleware/upload.js';

const router = express.Router();
const organizerOnly = [protect, authorize('organizer', 'admin')];

router.get('/', getEvents);
router.get('/categories', getCategories);
router.get('/mine/summary', ...organizerOnly, getOrganizerSummary);
router.get('/mine', ...organizerOnly, getMyEvents); // must stay above '/:id'
router.get('/:id', getEvent);
router.post('/', ...organizerOnly, createEvent);
router.put('/:id', ...organizerOnly, updateEvent);
router.post('/:id/poster', ...organizerOnly, uploadPoster, uploadEventPoster);
router.delete('/:id', ...organizerOnly, deleteEvent);

export default router;