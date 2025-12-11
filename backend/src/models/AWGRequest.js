import mongoose from 'mongoose';

const awgRequestSchema = new mongoose.Schema(
  {
    academicAdvisor: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User', 
      required: true 
    },
    awgName: { 
      type: String, 
      required: true,
      trim: true
    },
    visionMission: { 
      type: String, 
      trim: true 
    },
    awgEmail: { 
      type: String, 
      required: true,
      lowercase: true,
      trim: true
    },
    passwordHash: { 
      type: String, 
      required: true 
    },
    status: { 
      type: String, 
      enum: ['pending', 'accepted', 'rejected'], 
      default: 'pending' 
    },
    rejectionReason: {
      type: String,
      trim: true
    }
  },
  { 
    timestamps: true 
  }
);

// Index for efficient queries
awgRequestSchema.index({ academicAdvisor: 1, status: 1 });
awgRequestSchema.index({ awgEmail: 1 });

export const AWGRequest = mongoose.model('AWGRequest', awgRequestSchema);
