import mongoose from 'mongoose';

const eventRegistrationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  studentOrStaffId: { type: String, required: true },
  eventName: { type: String, required: true },
  eventType: { type: String, enum: ['workshop', 'trip', 'conference', 'awg_event'], required: true },
  registrationDate: { type: Date, default: Date.now },
  // Payment fields
  paymentRequired: { type: Boolean, default: false },
  paymentStatus: { type: String, enum: ['pending', 'completed', 'failed', 'not_required'], default: 'not_required' },
  paymentMethod: { type: String, enum: ['stripe', 'wallet', 'none'], default: 'none' },
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  amount: { type: Number, default: 0 }
});

export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);
