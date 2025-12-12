import express from 'express';
import { chatWithBot } from '../controllers/chatbotController.js';

const router = express.Router();

// Chat endpoint - no authentication required for public help
router.post('/chat', chatWithBot);

export default router;
