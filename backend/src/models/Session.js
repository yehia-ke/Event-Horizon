import mongoose from 'mongoose';

// Base Session schema
const sessionSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    duration: { type: Number, required: true }, // in hours
    sessionType: { type: String, enum: ['yoga', 'pilates', 'zumba', 'cross_circuit', 'aerobics', 'kickboxing'], required: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    maxParticipants: { type: Number, required: true }
  },
  { 
    timestamps: true,
  }
);

// Base Session model
export const Session = mongoose.model('Session', sessionSchema);