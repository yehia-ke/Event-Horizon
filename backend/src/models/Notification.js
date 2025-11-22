import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  vendorRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorApplicationRequest' },
  loyaltyProgramId: { type: mongoose.Schema.Types.ObjectId, ref: 'LoyaltyProgram' },
  eventName: { type: String },
  eventType: { type: String },
  eventStartTime: { type: Date },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: [
      'event_reminder_1day', 
      'event_reminder_1hour',
      'vendor_request_pending',
      'vendor_request_approved',
      'vendor_request_rejected',
      'loyalty_program_pending',
      'loyalty_program_approved',
      'loyalty_program_rejected',
      'new_loyalty_partner',
      'new_event_created'
    ], 
    required: true 
  },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// Index for efficient queries
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ event: 1, type: 1 });
notificationSchema.index({ vendorRequest: 1 });
notificationSchema.index({ loyaltyProgramId: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
