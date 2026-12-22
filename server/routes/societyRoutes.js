import express from 'express';
import {
  listSocieties, getSociety, getMySociety, updateMySociety, adminListSocieties, reviewSociety,
} from '../controllers/societyController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();
const organizerOnly = [protect, authorize('organizer')];
const adminOnly = [protect, authorize('admin')];

router.get('/', listSocieties);
router.get('/mine', ...organizerOnly, getMySociety);   // static routes stay above '/:id'
router.put('/mine', ...organizerOnly, updateMySociety);
router.get('/admin/all', ...adminOnly, adminListSocieties);
router.patch('/:id/review', ...adminOnly, reviewSociety);
router.get('/:id', getSociety);

export default router;