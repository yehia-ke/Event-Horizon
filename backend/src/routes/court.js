import express from 'express';
import { getAllCourts } from '../controllers/CourtController.js';
import { getAvailableCourts } from '../controllers/CourtController.js';
const router = express.Router();

router.get('/', getAllCourts);
router.get('/available', getAvailableCourts);
export default router;