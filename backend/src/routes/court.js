import express from 'express';
import { getAllCourts } from '../controllers/CourtController.js';

const router = express.Router();

router.get('/', getAllCourts);

export default router;