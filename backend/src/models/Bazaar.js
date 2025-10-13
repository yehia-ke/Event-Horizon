import mongoose from 'mongoose';

const attendeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
});

const vendorApplicationSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  attendees: {
    type: [attendeeSchema],
    validate: [arrayLimit, '{PATH} exceeds the limit of 5'],
    required: true,
  },
  boothSize: { type: String, required: true },
  duration: { type: String },
  location: { type: String },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending',
  },
  appliedAt: { type: Date, default: Date.now },
});

function arrayLimit(val) {
  return val.length <= 5;
}

const bazaarSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    registrationDeadline: { type: Date, required: true },
    location: { type: String, required: true },
    description: { type: String },
    applications: [vendorApplicationSchema],
  },
  { timestamps: true }
);

export const Bazaar = mongoose.model('Bazaar', bazaarSchema);
