import mongoose from 'mongoose';

const eventComplaintSchema = new mongoose.Schema({
  event: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true 
  },
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  complaintText: { 
    type: String, 
    required: true,
    minlength: 10,
    maxlength: 1000
  },
  category: {
    type: String,
    enum: ['logistics', 'content', 'behavior', 'safety', 'accessibility', 'other'],
    default: 'other'
  },
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'resolved', 'dismissed'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  resolution: {
    text: String,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: Date
  },
  eventName: String,
  eventType: String
}, { 
  timestamps: true 
});

// Indexes for efficient queries
eventComplaintSchema.index({ event: 1, createdAt: -1 });
eventComplaintSchema.index({ user: 1, createdAt: -1 });
eventComplaintSchema.index({ status: 1, createdAt: -1 });

export const EventComplaint = mongoose.model('EventComplaint', eventComplaintSchema);
