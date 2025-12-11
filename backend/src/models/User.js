import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Base User schema
const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['student', 'staff', 'professor', 'ta', 'admin', 'events_office', 'vendor', 'awg'], required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    emailVerified: { type: Boolean, default: false },
    passwordHash: { type: String, required: true },
    emailVerificationToken: { type: String },
    emailVerificationTokenExpires: { type: Date }
  },
  { 
    timestamps: true,
    discriminatorKey: 'role' // This field will determine the child type
  }
);

userSchema.methods.comparePassword = async function (password) {
  return bcrypt.compare(password, this.passwordHash);
};

// Base User model
export const User = mongoose.model('User', userSchema);

// Child models (discriminators)
export const Student = User.discriminator('student', new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  gucId: { type: String, required: true, index: true },
  registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  wallet: { type: Number, default: 0, min: 0 }
}, { toJSON: { virtuals: true } }).add({
  status: { type: String, enum: ['active', 'blocked'], default: 'active' }
}));

// Add status to non-admin users: active | blocked

export const Staff = User.discriminator('staff', new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  gucId: { type: String, required: true, index: true },
  registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  wallet: { type: Number, default: 0, min: 0 }
}, { toJSON: { virtuals: true } }).add({
  status: { type: String, enum: ['active', 'blocked'], default: 'active' }
}));

export const Professor = User.discriminator('professor', new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  gucId: { type: String, required: true, index: true },
  registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  participatingWorkshops: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  participatingConferences: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  wallet: { type: Number, default: 0, min: 0 }
}, { toJSON: { virtuals: true } }).add({
  status: { type: String, enum: ['active', 'blocked'], default: 'active' }
}));

export const TA = User.discriminator('ta', new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  gucId: { type: String, required: true, index: true },
  registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }],
  wallet: { type: Number, default: 0, min: 0 }
}, { toJSON: { virtuals: true } }).add({
  status: { type: String, enum: ['active', 'blocked'], default: 'active' }
}));

export const Admin = User.discriminator('admin', new mongoose.Schema({
  adminName: { type: String, required: true }
}));

export const EventsOffice = User.discriminator('events_office', new mongoose.Schema({
  eventName: { type: String, required: true }
}, { toJSON: { virtuals: true } }).add({
  status: { type: String, enum: ['active', 'blocked'], default: 'active' }
}));

export const Vendor = User.discriminator('vendor', new mongoose.Schema({
  companyName: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  contactPhone: { type: String },
  businessDescription: { type: String },
  taxCard: { type: String }, // File path to uploaded tax card
  logo: { type: String } // File path to uploaded company logo
}, { toJSON: { virtuals: true } }).add({
  status: { type: String, enum: ['active', 'blocked'], default: 'active' }
}));

export const AWG = User.discriminator('awg', new mongoose.Schema({
  awgName: { type: String, required: true },
  visionMission: { type: String },
  academicAdvisor: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  }
}, { toJSON: { virtuals: true } }).add({
  status: { type: String, enum: ['active', 'blocked'], default: 'active' }
}));