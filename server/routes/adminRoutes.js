import express from 'express';
import { getStats, listUsers, setUserActive, listAllEvents } from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
router.use(protect, authorize('admin'));

router.get('/stats', getStats);
router.get('/users', listUsers);
router.patch('/users/:id/active', setUserActive);
router.get('/events', listAllEvents);

export default router;