import mongoose from 'mongoose';

// Base Court schema
const courtSchema = new mongoose.Schema(
  {
    courtType: { type: String, enum: ['tennis', 'basketball', 'football'], required: true },
    availableSlots: [{ type: Date, required: true }]
  },
  { 
    timestamps: true,
  }
);

// Base Court model
export const Court = mongoose.model('Court', courtSchema);