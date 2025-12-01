import Stripe from 'stripe';
import { Payment } from '../models/Payment.js';
import { Event } from '../models/Event.js';
import { User } from '../models/User.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { sendPaymentReceipt } from '../utils/mailer.js';
import mongoose from 'mongoose';

// Initialize Stripe with your secret key
const stripeKey = process.env.STRIPE_SECRET_KEY;
if (!stripeKey) {
  console.warn('[Payment Controller] STRIPE_SECRET_KEY is not set in environment variables');
  console.warn('[Payment Controller] Payment functionality will not work until Stripe is configured');
}
const stripe = stripeKey ? new Stripe(stripeKey) : null;

/**
 * Create a Stripe payment intent for event registration
 * POST /api/payments/create-payment-intent
 */
export async function createPaymentIntent(req, res) {
  try {
    if (!stripe) {
      return res.status(500).json({ message: 'Stripe is not configured. Please add STRIPE_SECRET_KEY to environment variables.' });
    }

    const { eventId, amount } = req.body;
    const userId = req.user.id;

    if (!eventId || !amount) {
      return res.status(400).json({ message: 'Event ID and amount are required' });
    }

    // Validate event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Only trips and workshops can require payment
    if (event.eventType !== 'trip' && event.eventType !== 'workshop') {
      return res.status(400).json({ message: 'Payment not applicable for this event type' });
    }

    // Validate amount is within Stripe limits (max $999,999.99)
    if (amount > 999999.99) {
      return res.status(400).json({ 
        message: `Amount $${amount.toFixed(2)} exceeds maximum allowed ($999,999.99). Please check the event price.` 
      });
    }

    if (amount <= 0) {
      return res.status(400).json({ message: 'Invalid amount. Amount must be greater than 0.' });
    }

    // For trips/workshops, validate the amount matches the event price
    const eventPrice = event.price || 0;
    if (eventPrice !== amount) {
      return res.status(400).json({ 
        message: `Amount mismatch. Expected $${eventPrice.toFixed(2)} but received $${amount.toFixed(2)}` 
      });
    }

    // Create payment record
    const payment = new Payment({
      user: userId,
      event: eventId,
      eventType: event.eventType,
      amount: amount,
      paymentMethod: 'stripe',
      paymentStatus: 'pending',
      currency: 'usd'
    });

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe uses cents
      currency: 'usd',
      metadata: {
        userId: userId.toString(),
        eventId: eventId.toString(),
        eventName: event.eventName,
        paymentId: payment._id.toString()
      }
    });

    payment.stripePaymentIntentId = paymentIntent.id;
    await payment.save();

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentId: payment._id,
      amount: amount
    });
  } catch (error) {
    console.error('Create payment intent error:', error);
    res.status(500).json({ message: 'Failed to create payment intent', error: error.message });
  }
}

/**
 * Confirm Stripe payment and complete registration
 * POST /api/payments/confirm-stripe-payment
 */
export async function confirmStripePayment(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { paymentIntentId, eventId, registrationData } = req.body;
    const userId = req.user.id;

    if (!paymentIntentId || !eventId || !registrationData) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Retrieve payment intent from Stripe with charges expanded
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['charges.data']
    });

    if (paymentIntent.status !== 'succeeded') {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Payment not completed' });
    }

    // Find and update payment record
    const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntentId }).session(session);
    if (!payment) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Payment record not found' });
    }

    payment.paymentStatus = 'completed';
    // Safely get charge ID
    const charges = paymentIntent.charges?.data || [];
    if (charges.length > 0) {
      payment.stripeChargeId = charges[0].id;
    }
    await payment.save({ session });

    // Get event
    const event = await Event.findById(eventId).session(session);
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check capacity
    if (event.capacity && event.participants && event.participants.length >= event.capacity) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Event is at full capacity' });
    }

    // Check if already registered
    const existingReg = await EventRegistration.findOne({
      user: userId,
      eventName: event.eventName,
      eventType: event.eventType
    }).session(session);

    if (existingReg) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    // Create registration
    const registration = new EventRegistration({
      ...registrationData,
      user: userId,
      eventName: event.eventName,
      eventType: event.eventType,
      paymentRequired: true,
      paymentStatus: 'completed',
      paymentMethod: 'stripe',
      paymentId: payment._id,
      amount: payment.amount
    });

    await registration.save({ session });

    // Update event participants
    if (!event.participants) {
      event.participants = [];
    }
    event.participants.push(userId);
    await event.save({ session });

    // Update user registeredEvents
    const user = await User.findById(userId).session(session);
    if (!user.registeredEvents) {
      user.registeredEvents = [];
    }
    user.registeredEvents.push(event._id);
    await user.save({ session });

    await session.commitTransaction();

    // Send payment receipt email
    try {
      const userName = `${user.firstName} ${user.lastName}`.trim() || user.name || 'User';
      await sendPaymentReceipt(user.email, {
        userName,
        eventName: event.eventName,
        eventType: event.eventType,
        amount: payment.amount * 100, // Convert to cents for the email formatter
        paymentMethod: 'stripe',
        transactionId: payment.stripeChargeId || payment.stripePaymentIntentId,
        paymentDate: payment.paidAt || new Date()
      });
      console.log('[Payment] Receipt email sent to', user.email);
    } catch (emailError) {
      console.error('[Payment] Failed to send receipt email:', emailError);
      // Don't fail the transaction if email fails
    }

    res.json({
      success: true,
      message: 'Payment completed and registration successful',
      registration,
      payment: {
        id: payment._id,
        amount: payment.amount,
        status: payment.paymentStatus
      }
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Confirm payment error:', error);
    res.status(500).json({ message: 'Failed to confirm payment', error: error.message });
  } finally {
    session.endSession();
  }
}

/**
 * Pay with wallet
 * POST /api/payments/pay-with-wallet
 */
export async function payWithWallet(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { eventId, registrationData } = req.body;
    const userId = req.user.id;

    if (!eventId || !registrationData) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Get event
    const event = await Event.findById(eventId).session(session);
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
    }

    // Only trips and workshops can require payment
    if (event.eventType !== 'trip' && event.eventType !== 'workshop') {
      await session.abortTransaction();
      return res.status(400).json({ message: 'This event does not require payment' });
    }

    const amount = event.price || 0;
    
    // Check if event actually requires payment
    if (!amount || amount === 0) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'This event is free and does not require payment' });
    }

    // Get user and check wallet balance
    const user = await User.findById(userId).session(session);
    if (!user.wallet || user.wallet < amount) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'Insufficient wallet balance',
        required: amount,
        available: user.wallet || 0
      });
    }

    // Check capacity
    if (event.capacity && event.participants && event.participants.length >= event.capacity) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Event is at full capacity' });
    }

    // Check if already registered
    const existingReg = await EventRegistration.findOne({
      user: userId,
      eventName: event.eventName,
      eventType: event.eventType
    }).session(session);

    if (existingReg) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    // Create payment record
    const payment = new Payment({
      user: userId,
      event: eventId,
      eventType: event.eventType,
      amount: amount,
      paymentMethod: 'wallet',
      paymentStatus: 'completed',
      currency: 'usd'
    });

    await payment.save({ session });

    // Deduct from wallet
    user.wallet -= amount;
    await user.save({ session });

    // Create registration
    const registration = new EventRegistration({
      ...registrationData,
      user: userId,
      eventName: event.eventName,
      eventType: event.eventType,
      paymentRequired: true,
      paymentStatus: 'completed',
      paymentMethod: 'wallet',
      paymentId: payment._id,
      amount: amount
    });

    await registration.save({ session });

    // Update event participants
    if (!event.participants) {
      event.participants = [];
    }
    event.participants.push(userId);
    await event.save({ session });

    // Update user registeredEvents
    if (!user.registeredEvents) {
      user.registeredEvents = [];
    }
    user.registeredEvents.push(event._id);
    await user.save({ session });

    await session.commitTransaction();

    // Send payment receipt email
    try {
      const userName = `${user.firstName} ${user.lastName}`.trim() || user.name || 'User';
      await sendPaymentReceipt(user.email, {
        userName,
        eventName: event.eventName,
        eventType: event.eventType,
        amount: payment.amount * 100, // Convert to cents for the email formatter
        paymentMethod: 'wallet',
        transactionId: payment._id.toString(),
        paymentDate: payment.paidAt || new Date()
      });
      console.log('[Payment] Receipt email sent to', user.email);
    } catch (emailError) {
      console.error('[Payment] Failed to send receipt email:', emailError);
      // Don't fail the transaction if email fails
    }

    res.json({
      success: true,
      message: 'Payment completed with wallet and registration successful',
      registration,
      payment: {
        id: payment._id,
        amount: payment.amount,
        status: payment.paymentStatus
      },
      remainingBalance: user.wallet
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Wallet payment error:', error);
    res.status(500).json({ message: 'Failed to process wallet payment', error: error.message });
  } finally {
    session.endSession();
  }
}

/**
 * Get user's payment history
 * GET /api/payments/my-payments
 */
export async function getMyPayments(req, res) {
  try {
    const userId = req.user.id;
    const payments = await Payment.find({ user: userId })
      .populate('event', 'eventName eventType startTime')
      .sort({ createdAt: -1 });

    res.json(payments);
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ message: 'Failed to fetch payments', error: error.message });
  }
}

/**
 * Get user's wallet balance
 * GET /api/payments/wallet-balance
 */
export async function getWalletBalance(req, res) {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      balance: user.wallet || 0,
      currency: 'usd'
    });
  } catch (error) {
    console.error('Get wallet balance error:', error);
    res.status(500).json({ message: 'Failed to fetch wallet balance', error: error.message });
  }
}

/**
 * Add funds to wallet (Admin only - for testing/demo purposes)
 * POST /api/payments/add-wallet-funds
 */
export async function addWalletFunds(req, res) {
  try {
    const { amount } = req.body;
    const userId = req.user.id;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.wallet) {
      user.wallet = 0;
    }

    user.wallet += amount;
    await user.save();

    res.json({
      success: true,
      message: 'Funds added to wallet',
      newBalance: user.wallet
    });
  } catch (error) {
    console.error('Add wallet funds error:', error);
    res.status(500).json({ message: 'Failed to add funds', error: error.message });
  }
}
