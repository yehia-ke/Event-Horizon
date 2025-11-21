import mongoose from 'mongoose';

const signupRequestSchema = new mongoose.Schema({
  role: { type: String, enum: ['staff','professor','ta','student'], required: true },
  email: { type: String, required: true, lowercase: true },
  passwordHash: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed }, // stores firstName/lastName/gucId/etc
  status: { type: String, enum: ['pending','approved','rejected','completed'], default: 'pending' },
  // verification token stored when admin approves; used to generate the verify link shown to admin
  verificationToken: { type: String },
  verificationLink: { type: String },
  verificationSentAt: { type: Date },
  verifiedAt: { type: Date }
}, { timestamps: true });

// Add index for efficient GUC ID lookup in pending requests
signupRequestSchema.index({ 'data.gucId': 1, status: 1 });

export const SignupRequest = mongoose.model('SignupRequest', signupRequestSchema);
