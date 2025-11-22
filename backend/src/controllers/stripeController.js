import Stripe from 'stripe';
import { VendorApplicationRequest } from '../models/VendorApplicationRequest.js';
import { sendReceiptEmail, sendQrCodesEmail } from '../utils/mailer.js';
import dotenv from 'dotenv';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

// Create a Stripe payment intent for vendor application (embedded payment)
export const createVendorPaymentIntent = async (req, res) => {
  try {
    const { id } = req.params; // application id
    
    const application = await VendorApplicationRequest.findById(id).populate('vendorId').populate('eventId');
    if (!application) return res.status(404).json({ message: 'Application not found' });

    // Verify ownership
    if (!application.vendorId || application.vendorId._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Not authorized to pay for this application' });
    }

    // Check if already paid
    if (application.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Payment already completed' });
    }

    // Ensure fee is calculated
    if (!application.feeAmount || application.feeAmount <= 0) {
      return res.status(400).json({ message: 'Payment fee not calculated yet' });
    }

    // Check payment deadline
    if (application.paymentDeadline && new Date() > new Date(application.paymentDeadline)) {
      return res.status(400).json({ message: 'Payment deadline has passed' });
    }

    // ✅ MANDATORY: Check that all attendees have uploaded IDs
    if (application.attendees && application.attendees.length > 0) {
      const missingIds = application.attendees.filter((attendee, index) => {
        return !attendee.idDocument || !attendee.idDocument.filename;
      });

      if (missingIds.length > 0) {
        const missingNames = missingIds.map((a, idx) => {
          const originalIndex = application.attendees.findIndex(att => att === a);
          return `${a.name} (Attendee #${originalIndex + 1})`;
        }).join(', ');
        
        console.log('[vendor-payment] ❌ Payment blocked - missing IDs for:', missingNames);
        return res.status(400).json({ 
          message: `All attendees must upload ID documents before payment. Missing IDs for: ${missingNames}`,
          missingCount: missingIds.length,
          totalAttendees: application.attendees.length
        });
      }
      
      console.log('[vendor-payment] ✅ All attendee IDs verified');
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(application.feeAmount * 100), // Stripe uses cents
      currency: 'usd',
      metadata: {
        applicationId: application._id.toString(),
        vendorId: application.vendorId._id.toString(),
        eventId: application.eventId?._id.toString() || '',
        eventName: application.eventId?.eventName || 'Vendor Application',
        eventType: application.eventType
      }
    });

    console.log('[vendor-payment] Created payment intent:', paymentIntent.id, 'for application:', application._id);

    res.json({
      clientSecret: paymentIntent.client_secret,
      amount: application.feeAmount,
      paymentIntentId: paymentIntent.id
    });
  } catch (err) {
    console.error('💥 Error creating vendor payment intent:', err);
    res.status(500).json({ message: err.message });
  }
};

// Confirm vendor payment and update application status
export const confirmVendorPayment = async (req, res) => {
  try {
    const { paymentIntentId, applicationId } = req.body;

    if (!paymentIntentId || !applicationId) {
      return res.status(400).json({ message: 'Missing required fields: paymentIntentId and applicationId' });
    }

    // Retrieve payment intent from Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['charges.data']
    });

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ message: 'Payment not completed' });
    }

    // Find application
    const application = await VendorApplicationRequest.findById(applicationId).populate('vendorId').populate('eventId');
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Verify ownership
    if (!application.vendorId || application.vendorId._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Update payment status
    const charges = paymentIntent.charges?.data || [];
    application.paymentReceipt = {
      amount: paymentIntent.amount / 100, // Convert from cents
      method: 'stripe',
      transactionId: charges.length > 0 ? charges[0].id : paymentIntent.id,
      paidAt: new Date(),
    };
    application.paymentStatus = 'paid';
    await application.save();

    console.log('[vendor-payment] Payment confirmed for application:', applicationId);

    // Send receipt and QR codes
    try {
      const vendorEmail = application.vendorId?.email || application.contactEmail;
      if (vendorEmail) {
        await sendReceiptEmail(vendorEmail, application.paymentReceipt);
        await sendQrCodesEmail(vendorEmail, application);
        console.log('[vendor-payment] Receipt and QR codes sent to:', vendorEmail);
      }
    } catch (err) {
      console.error('[vendor-payment] Failed to send emails:', err);
    }

    res.json({
      success: true,
      message: 'Payment confirmed successfully',
      application: {
        id: application._id,
        paymentStatus: application.paymentStatus,
        paymentReceipt: application.paymentReceipt
      }
    });
  } catch (err) {
    console.error('💥 Error confirming vendor payment:', err);
    res.status(500).json({ message: err.message });
  }
};

// Create a Stripe checkout session for vendor payment (LEGACY - for redirect)
export const createPaymentSession = async (req, res) => {
  try {
    const { id } = req.params; // application id
    
    const application = await VendorApplicationRequest.findById(id).populate('vendorId').populate('eventId');
    if (!application) return res.status(404).json({ message: 'Application not found' });

    // Verify ownership
    if (!application.vendorId || application.vendorId._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'Not authorized to pay for this application' });
    }

    // Check if already paid
    if (application.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Payment already completed' });
    }

    // Ensure fee is calculated
    if (!application.feeAmount) {
      return res.status(400).json({ message: 'Payment fee not calculated yet' });
    }

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `${application.eventType === 'booth' ? 'Booth' : 'Bazaar'} Participation Fee`,
              description: `${application.eventId?.eventName || 'Event'} - ${application.requestedSize || application.boothSize || '2x2'}`,
            },
            unit_amount: Math.round(application.feeAmount * 100), // Stripe uses cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_BASE || 'http://localhost:5000'}/vendor?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_BASE || 'http://localhost:5000'}/vendor?payment=cancelled`,
      metadata: {
        applicationId: application._id.toString(),
        vendorId: application.vendorId._id.toString(),
      },
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (err) {
    console.error('💥 Error creating payment session:', err);
    res.status(500).json({ message: err.message });
  }
};

// Webhook to handle Stripe payment confirmation
export const handleStripeWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    // Only verify signature if webhook secret is configured
    if (webhookSecret && !webhookSecret.includes('placeholder') && !webhookSecret.includes('testwebhook')) {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } else {
      // For testing without Stripe CLI - accept raw event (INSECURE, only for dev!)
      console.warn('⚠️ [stripe-webhook] Webhook signature verification DISABLED (no valid secret)');
      event = JSON.parse(req.body.toString());
    }
  } catch (err) {
    console.error('⚠️ Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    try {
      const applicationId = session.metadata.applicationId;
      const application = await VendorApplicationRequest.findById(applicationId).populate('vendorId');

      if (!application) {
        console.error('[stripe-webhook] Application not found:', applicationId);
        return res.status(404).json({ message: 'Application not found' });
      }

      // Update payment status
      application.paymentReceipt = {
        amount: session.amount_total / 100, // Convert from cents
        method: 'stripe',
        transactionId: session.payment_intent,
        paidAt: new Date(),
      };
      application.paymentStatus = 'paid';
      await application.save();

      console.log('[stripe-webhook] Payment recorded for application:', applicationId);

      // Send receipt and QR codes
      try {
        const vendorEmail = application.vendorId?.email || application.contactEmail;
        if (vendorEmail) {
          await sendReceiptEmail(vendorEmail, application.paymentReceipt);
          await sendQrCodesEmail(vendorEmail, application);
          console.log('[stripe-webhook] Receipt and QR codes sent to:', vendorEmail);
        }
      } catch (err) {
        console.error('[stripe-webhook] Failed to send emails:', err);
      }
    } catch (err) {
      console.error('[stripe-webhook] Error processing payment:', err);
      return res.status(500).json({ message: 'Error processing payment' });
    }
  }

  res.json({ received: true });
};

// Verify payment status (for frontend to check after redirect)
export const verifyPayment = async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    
    if (session.payment_status === 'paid') {
      const applicationId = session.metadata.applicationId;
      const application = await VendorApplicationRequest.findById(applicationId);
      
      res.json({
        paid: true,
        application: application,
        transactionId: session.payment_intent,
      });
    } else {
      res.json({ paid: false });
    }
  } catch (err) {
    console.error('💥 Error verifying payment:', err);
    res.status(500).json({ message: err.message });
  }
};
