import mongoose from 'mongoose';

const vendorApplicationSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bazaar: { type: mongoose.Schema.Types.ObjectId, ref: 'Bazaar' },
  type: { type: String, enum: ['bazaar', 'booth'], required: true },
  boothSize: { type: String, enum: ['2x2', '4x4'], required: true },
  durationWeeks: { type: Number }, // only for booths
  location: { type: String }, // only for booths
  attendees: [
    {
      name: String,
      email: String
    }
  ],
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  },
  createdAt: { type: Date, default: Date.now }
});

export const VendorApplication = mongoose.model('VendorApplication', vendorApplicationSchema);
