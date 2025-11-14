import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  eventName: { type: String, required: true },
  eventType: { type: String, required: true },
  eventStartTime: { type: Date, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['event_reminder_1day', 'event_reminder_1hour'], required: true },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// Index for efficient queries
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ event: 1, type: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
