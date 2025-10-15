import mongoose from 'mongoose';

const vendorParticipationRequestSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    eventType: { type: String, enum: ['bazaar', 'booth'], required: true },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    
    // Bazaar-specific fields
    boothSize: { 
      type: String, 
      enum: ['2x2', '4x4'],
      required: function() { return this.eventType === 'bazaar'; }
    },
    
    // Booth-specific fields (booth events might have additional requirements)
    requestedSize: { 
      type: String, 
      enum: ['2x2', '4x4'],
      required: function() { return this.eventType === 'booth'; }
    },
    
    // Common fields
    companyName: { type: String, required: true },
    contactPerson: { type: String, required: true },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, required: true },
    businessDescription: { type: String, required: true },
    specialRequirements: { type: String }, // Special requirements from vendor
    requestMessage: { type: String }, // Optional message from vendor
    
    // Admin response fields
    responseMessage: { type: String }, // Optional response from events office/admin
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Who reviewed the request
    reviewedAt: { type: Date }
  },
  { 
    timestamps: true 
  }
);

// Index for efficient queries
vendorParticipationRequestSchema.index({ eventId: 1, status: 1 });
vendorParticipationRequestSchema.index({ vendorId: 1, status: 1 });

export const VendorParticipationRequest = mongoose.model('VendorParticipationRequest', vendorParticipationRequestSchema);