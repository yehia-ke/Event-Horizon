import mongoose from 'mongoose';

const eventRegistrationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  studentOrStaffId: { type: String, required: true },
  eventName: { type: String, required: true },
  eventType: { type: String, enum: ['workshop', 'trip'], required: true },
  registrationDate: { type: Date, default: Date.now }
});

export const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);
