import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    type: { 
      type: String, 
      enum: ['workshop_submitted', 'workshop_approved', 'workshop_rejected', 'workshop_published', 'edit_requested'], 
      required: true 
    },
    title: { 
      type: String, 
      required: true 
    },
    message: { 
      type: String, 
      required: true 
    },
    relatedId: { 
      type: mongoose.Schema.Types.ObjectId, 
      refPath: 'relatedModel'
    },
    relatedModel: { 
      type: String, 
      enum: ['Event', 'Workshop', 'User'] 
    },
    read: { 
      type: Boolean, 
      default: false 
    },
    createdAt: { 
      type: Date, 
      default: Date.now 
    }
  },
  { timestamps: true }
);

// Index for faster queries
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
