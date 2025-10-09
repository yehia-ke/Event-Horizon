import express from 'express';
import { getAllSessions } from '../controllers/SessionController.js';

const router = express.Router();

router.get('/', getAllSessions);

export default router;