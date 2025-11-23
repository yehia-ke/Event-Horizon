import mongoose from 'mongoose';

const pollSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: false },
    durationWeeks: { type: Number, required: false },
    location: { type: String, required: false },
    vendorRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'VendorApplicationRequest' }],
    // votes: array of { voter, vendorRequest } to allow one vote per user per poll
    votes: [{ voter: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, vendorRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorApplicationRequest' }, createdAt: { type: Date, default: Date.now } }],
    status: { type: String, enum: ['open', 'closed', 'completed'], default: 'open' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

pollSchema.index({ eventId: 1, durationWeeks: 1, location: 1 });

export const Poll = mongoose.model('Poll', pollSchema, 'polls');
