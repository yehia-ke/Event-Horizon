import mongoose from 'mongoose';

const courtReservationSchema = new mongoose.Schema(
  {
    court: { type: mongoose.Schema.Types.ObjectId, ref: 'Court', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    slot: { type: Date, required: true },
    studentName: { type: String },
    gucId: { type: String },
  },
  { timestamps: true }
);

courtReservationSchema.index({ court: 1, slot: 1 }, { unique: true });

export const CourtReservation = mongoose.model('CourtReservation', courtReservationSchema);
