import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

// Base User schema
const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['student', 'staff', 'professor', 'ta', 'admin', 'events_office', 'vendor'], required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true }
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
  gucId: { type: String, required: true },
  registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }]
}));

export const Staff = User.discriminator('staff', new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  gucId: { type: String, required: true },
  registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }]
}));

export const Professor = User.discriminator('professor', new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  gucId: { type: String, required: true },
  registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }]
}));

export const TA = User.discriminator('ta', new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  gucId: { type: String, required: true },
  registeredEvents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Event' }]
}));

export const Admin = User.discriminator('admin', new mongoose.Schema({
  adminName: { type: String, required: true }
}));

export const EventsOffice = User.discriminator('events_office', new mongoose.Schema({
  eventName: { type: String, required: true }
}));

export const Vendor = User.discriminator('vendor', new mongoose.Schema({
  companyName: { type: String, required: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true }
}));