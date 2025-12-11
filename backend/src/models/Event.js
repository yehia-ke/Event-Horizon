import mongoose from 'mongoose';

// Base Event schema
const eventSchema = new mongoose.Schema(
  {
    eventType: { type: String, enum: ['workshop', 'trip', 'bazaar', 'booth', 'conference', 'awg_event'], required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    location: { type: String, required: false }, // Optional in base, required in specific discriminators
    eventName: { type: String, required: true },
    description: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    registrationDeadline: { type: Date, required: true },
    // Roles to exclude from seeing this event (e.g. ['student','vendor'])
    excludedUserTypes: [{ type: String }],
    // Optional whitelist: if present and non-empty, only users in this list (or owners/admin/events_office) can see the event
    allowedUserIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'published'], default: 'pending' },
    editRequested: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
    // Comments and ratings: array of subdocuments stored on the event
    comments: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      rating: { type: Number, min: 1, max: 5 },
      text: { type: String },
      createdAt: { type: Date, default: Date.now },
      updatedAt: { type: Date }
    }]
  },
  { 
    timestamps: true,
    discriminatorKey: 'eventType' // This field will determine the child type
  }
);

// Base Event model
export const Event = mongoose.model('Event', eventSchema);

// Child models (discriminators)
export const Workshop = Event.discriminator('workshop', new mongoose.Schema({
  location: { type: String, required: true }, // Required for workshops
  fullAgenda: { type: String, required: true },
  faculty: { type: String, required: true },
  budget: { type: Number, required: true },
  fundingSource: { type: String, required: true },
  extraResources: { type: String },
  capacity: { type: Number, required: true },
  price: { type: Number, required: false, default: 0 }, // Optional price - free if 0 or undefined
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  professorParticipants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  certificatesSent: { type: Boolean, default: false } // Track if certificates have been sent
}));

export const Trip = Event.discriminator('trip', new mongoose.Schema({
  location: { type: String, required: true }, // Required for trips
  price: { type: Number, required: false, default: 0 }, // Optional price - free if 0 or undefined
  capacity: { type: Number, required: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}));

export const Bazaar = Event.discriminator('bazaar', new mongoose.Schema({
  location: { type: String, required: true }, // Required for bazaars
  companies: [{
    vendorParticipants: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true },
    boothSize: { type: String, enum: ['2x2', '4x4'], required: true }
  }]
}));

export const Booth = Event.discriminator('booth', new mongoose.Schema({
  location: { type: String, required: true }, // Required for booths
  vendorParticipants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true }],
  size: { type: String, enum: ['2x2', '4x4'], required: true }
}));

export const Conference = Event.discriminator('conference', new mongoose.Schema({
  fullAgenda: { type: String, required: true },
  websiteLink: { type: String, required: true },
  budget: { type: Number, required: true },
  fundingSource: { type: String, required: true },
  extraResources: { type: String },
  capacity: { type: Number, required: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  professorParticipants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}));

export const AWGEvent = Event.discriminator('awg_event', new mongoose.Schema({
  location: { type: String, required: true }, // Required for AWG events
  capacity: { type: Number, required: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  awgName: { type: String, required: true }
}));