import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
  createPaymentIntent,
  confirmStripePayment,
  payWithWallet,
  getMyPayments,
  getWalletBalance,
  addWalletFunds
} from '../controllers/paymentController.js';

const router = express.Router();

// All payment routes require authentication
router.use(authenticateToken);

// Stripe payment routes
router.post('/create-payment-intent', createPaymentIntent);
router.post('/confirm-stripe-payment', confirmStripePayment);

// Wallet payment routes
router.post('/pay-with-wallet', payWithWallet);
router.get('/wallet-balance', getWalletBalance);
router.post('/add-wallet-funds', addWalletFunds); // For testing/demo

// Payment history
router.get('/my-payments', getMyPayments);

export default router;
