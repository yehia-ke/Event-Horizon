import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  // Keep the lou branch schema - more comprehensive
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  vendorRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorApplicationRequest' },
  loyaltyProgramId: { type: mongoose.Schema.Types.ObjectId, ref: 'LoyaltyProgram' },
  awgRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'AWGRequest' },
  awgEvent: { type: mongoose.Schema.Types.ObjectId, ref: 'AWGEvent' },
  eventComplaint: { type: mongoose.Schema.Types.ObjectId, ref: 'EventComplaint' },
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
      'new_event_created',
      // Keep HEAD branch notification types as well
      'workshop_submitted',
      'workshop_approved',
      'workshop_rejected',
      'workshop_published',
      'edit_requested',
      // AWG notification types
      'awg_request_pending',
      'awg_request_accepted',
      'awg_request_rejected',
      // AWG Event notification types
      'awg_event_pending',
      'awg_event_accepted',
      'awg_event_rejected',
      // Event complaint notification types
      'event_complaint_submitted',
      'event_complaint_resolved'
    ], 
    required: true 
  },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  // Additional fields from HEAD branch for compatibility
  title: { type: String },
  relatedId: { type: mongoose.Schema.Types.ObjectId, refPath: 'relatedModel' },
  relatedModel: { type: String, enum: ['Event', 'Workshop', 'User', 'VendorApplicationRequest', 'LoyaltyProgram', 'AWGRequest', 'AWGEvent', 'EventComplaint'] }
}, { timestamps: true });

// Index for efficient queries - combine both branch indexes
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ event: 1, type: 1 });
notificationSchema.index({ vendorRequest: 1 });
notificationSchema.index({ loyaltyProgramId: 1 });
// Compound index to prevent duplicate reminders
notificationSchema.index({ user: 1, event: 1, type: 1 }, { unique: true, sparse: true });

export const Notification = mongoose.model('Notification', notificationSchema);
