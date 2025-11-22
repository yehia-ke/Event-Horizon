import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  eventType: { type: String, enum: ['workshop', 'trip'], required: true },
  amount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['stripe', 'wallet'], required: true },
  paymentStatus: { type: String, enum: ['pending', 'completed', 'failed', 'refunded'], default: 'pending' },
  stripePaymentIntentId: { type: String }, // For Stripe payments
  stripeChargeId: { type: String }, // For completed Stripe payments
  currency: { type: String, default: 'usd' },
  refundReason: { type: String },
  refundedAt: { type: Date }, // When the payment was refunded
  metadata: { type: mongoose.Schema.Types.Mixed } // For any additional data
}, { timestamps: true });

export const Payment = mongoose.model('Payment', paymentSchema);
