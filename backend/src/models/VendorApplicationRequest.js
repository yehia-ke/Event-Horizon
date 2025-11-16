import mongoose from 'mongoose';

const vendorApplicationRequestSchema = new mongoose.Schema(
  {
    eventId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Event', 
      required: true // Now always required - booth events are created automatically
    },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    eventType: { type: String, enum: ['bazaar', 'booth'], required: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'cancelled'], default: 'pending' },
    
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
    
    // Platform booth specific fields
    durationWeeks: { 
      type: Number, 
      min: 1, 
      max: 4,
      required: function() { return this.eventType === 'booth'; }
    },
    location: { 
      type: String,
      required: function() { return this.eventType === 'booth'; }
    },
    
    // Optional fields
    specialRequirements: { type: String }, // Special requirements from vendor
    requestMessage: { type: String }, // Optional message from vendor
    
    // Vendor information (auto-populated from User model)
    companyName: { type: String },
    contactPerson: { type: String }, // firstName + lastName from vendor
    contactEmail: { type: String }, // email from vendor
    contactPhone: { type: String },
    businessDescription: { type: String },
    
    // Attendees information (max 5 individuals)
    attendees: {
      type: [{
        name: { type: String, required: true },
        email: { type: String, required: true },
        idDocument: { 
          filename: { type: String },
          originalName: { type: String },
          path: { type: String },
          uploadedAt: { type: Date }
        }
      }],
      validate: {
        validator: function(attendees) {
          return attendees.length <= 5;
        },
        message: 'Maximum of 5 attendees allowed'
      },
      required: true
    },
    
    // Admin response fields
    responseMessage: { type: String }, // Optional response from events office/admin
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Who reviewed the request
    reviewedAt: { type: Date },

    // Payment fields
    feeAmount: { type: Number }, // Calculated fee for participation (in your currency units)
    paymentDeadline: { type: Date }, // 3 days after acceptance
    paymentStatus: { type: String, enum: ['none', 'pending', 'paid', 'overdue'], default: 'none' },
    paymentReceipt: {
      amount: { type: Number },
      method: { type: String },
      transactionId: { type: String },
      paidAt: { type: Date }
    }
  },
  { 
    timestamps: true 
  }
);

// Index for efficient queries
vendorApplicationRequestSchema.index({ eventId: 1, status: 1 });
vendorApplicationRequestSchema.index({ vendorId: 1, status: 1 });

export const VendorApplicationRequest = mongoose.model('VendorApplicationRequest', vendorApplicationRequestSchema, 'vendorparticipationrequests');