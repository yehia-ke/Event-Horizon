import mongoose from 'mongoose';

const loyaltyProgramSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
      // Removed unique constraint - vendors can have multiple programs (but only one active at a time)
    },
    companyName: {
      type: String,
      required: true
    },
    discountRate: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      validate: {
        validator: Number.isInteger,
        message: 'Discount rate must be an integer'
      }
    },
    promoCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 20
    },
    termsAndConditions: {
      type: String,
      required: true,
      minlength: 10
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'rejected', 'cancelled'],
      default: 'pending'
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    approvedAt: {
      type: Date,
      default: null
    },
    rejectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    rejectedAt: {
      type: Date,
      default: null
    },
    rejectionReason: {
      type: String,
      default: ''
    },
    brandLogo: {
      type: String, // URL or base64 image
      default: null
    },
    brandDescription: {
      type: String,
      default: ''
    },
    contactEmail: {
      type: String,
      required: true
    },
    contactPhone: {
      type: String,
      default: ''
    },
    website: {
      type: String,
      default: ''
    },
    category: {
      type: String,
      enum: ['Food & Beverage', 'Fashion & Apparel', 'Electronics', 'Health & Beauty', 'Education', 'Entertainment', 'Travel', 'Services', 'Other'],
      default: 'Other'
    },
    cancelledAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Index for faster queries
loyaltyProgramSchema.index({ status: 1 });
loyaltyProgramSchema.index({ promoCode: 1 });
loyaltyProgramSchema.index({ vendorId: 1 });
loyaltyProgramSchema.index({ vendorId: 1, status: 1 }); // Compound index for finding active programs per vendor

export const LoyaltyProgram = mongoose.model('LoyaltyProgram', loyaltyProgramSchema);
