import express from 'express';
import { handleStripeWebhook } from '../controllers/stripeController.js';

const router = express.Router();

// Stripe webhook - requires raw body, so we handle it separately
router.post('/webhook', express.raw({ type: 'application/json' }), handleStripeWebhook);

export default router;
