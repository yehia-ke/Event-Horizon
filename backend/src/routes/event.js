import express from 'express';
import { getAllEvents } from '../controllers/EventController.js';

const router = express.Router();

router.get('/', getAllEvents);

export default router;