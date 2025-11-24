# Conference Registration Feature - Update

## Overview
Conferences now support user registration! Students, Staff, TAs, and Professors can register for conferences just like workshops and trips.

## Changes Made

### Backend Updates

#### 1. Event Model (`Event.js`)
Added capacity and participants fields to the Conference discriminator:
```javascript
export const Conference = Event.discriminator('conference', new mongoose.Schema({
  fullAgenda: { type: String, required: true },
  websiteLink: { type: String, required: true },
  budget: { type: Number, required: true },
  fundingSource: { type: String, required: true },
  extraResources: { type: String },
  capacity: { type: Number, required: true },        // NEW
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]  // NEW
}));
```

#### 2. Event Controller (`EventController.js`)
- Updated `registerForEvent()` to include Conference
- Updated `unregisterForEvent()` to include Conference
- Added `capacity` field to `createConferenceSchema` validation (required)
- Added `capacity` field to `updateConferenceSchema` validation (optional)

**Before:**
```javascript
// Find event and use correct discriminator
let event = await Workshop.findById(eventId);
if (!event) event = await Trip.findById(eventId);
```

**After:**
```javascript
// Find event and use correct discriminator
let event = await Workshop.findById(eventId);
if (!event) event = await Trip.findById(eventId);
if (!event) event = await Conference.findById(eventId);  // NEW
```

### Frontend Updates

#### 1. Conference Type Interface (`conferences.ts` & `events.ts`)
Added capacity and participants fields:
```typescript
export interface Conference {
  // ...existing fields
  capacity: number              // NEW
  participants: string[]        // NEW
}

export interface CreateConferenceData {
  // ...existing fields
  capacity: number              // NEW - required
}

export interface UpdateConferenceData {
  // ...existing fields
  capacity?: number             // NEW - optional
}
```

#### 2. My Conferences Page (`MyConferences.tsx`)
- Added capacity input field to create modal (required)
- Added capacity input field to edit modal
- Updated conference card to show participant count: `5 / 50 participants`
- Added capacity to form state initialization
- Added capacity to update check in `handleUpdateConference`

#### 3. Event Card Component (`EventCard.tsx`)
Updated conference details section to show capacity:
```tsx
<div className="bg-[#271E37]/30 p-3 rounded-lg">
  <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Capacity</p>
  <p className="text-gray-200 font-medium">
    {event.participants?.length || 0} / {event.capacity} participants
  </p>
</div>
```

## Feature Details

### Conference Registration Flow

#### 1. **Creating a Conference**
Events Office users must now specify the maximum capacity when creating a conference:
```
Conference Name: AI Summit 2025
Location: Cairo
Capacity: 100 participants  ← NEW REQUIRED FIELD
```

#### 2. **Viewing Conferences**
- Events Office: See participant count in "My Conferences" page
- Students/Staff/TA/Professor: See registration button on Events page

#### 3. **Registering for Conference**
```
Student clicks "Register Now" on conference
  ↓
Backend checks:
  - Is user already registered? ❌ Error: "Already registered"
  - Is conference full? ❌ Error: "Event is full"
  - Valid event type? ✅ Conference has capacity
  ↓
User added to participants array
  ↓
Success: "Registered successfully!"
```

#### 4. **Capacity Management**
- ✅ System enforces capacity limits
- ✅ Shows "Event is full" when capacity reached
- ✅ Displays current registration count (e.g., "45/100")
- ✅ Events Office can update capacity in edit modal

## User Experience

### For Events Office
**Creating a Conference:**
1. Click "My Conferences"
2. Click "+ Create Conference"
3. Fill in all fields including:
   - Conference Name
   - Location
   - Dates and times
   - Description and agenda
   - Website link
   - Budget and funding
   - **Capacity** ← NEW
4. Click "Create Conference"

**Viewing Registrations:**
- Conference cards show: `15 / 50 participants`
- Can update capacity in edit modal

### For Student/Staff/TA/Professor
**Registering for Conference:**
1. Navigate to Events page
2. Find conference event
3. Click "Register Now" button
4. See immediate feedback (optimistic UI)
5. Receive success message

**Unregistering:**
1. Click "Unregister" button on registered conference
2. Immediate removal from participants list

## Database Schema

### Conference Document Example
```json
{
  "_id": "65f8a3b2c1d4e5f6g7h8i9j0",
  "eventType": "conference",
  "ownerId": "507f1f77bcf86cd799439011",
  "eventName": "AI Summit 2025",
  "location": "Cairo, Egypt",
  "description": "Annual AI conference...",
  "startTime": "2025-11-15T09:00:00Z",
  "endTime": "2025-11-17T18:00:00Z",
  "registrationDeadline": "2025-11-01T23:59:59Z",
  "fullAgenda": "Day 1: Keynotes...",
  "websiteLink": "https://aisummit2025.com",
  "budget": 50000,
  "fundingSource": "GUC",
  "extraResources": "AV equipment, catering",
  "capacity": 100,                           // NEW
  "participants": [                          // NEW
    "507f1f77bcf86cd799439012",
    "507f1f77bcf86cd799439013",
    "507f1f77bcf86cd799439014"
  ],
  "createdAt": "2025-10-17T10:00:00Z",
  "updatedAt": "2025-10-17T10:00:00Z"
}
```

## API Endpoints

### Registration Endpoints (Now Support Conferences)
```
POST /api/events/:eventId/register
- Supports: Workshop, Trip, Conference ← UPDATED
- Checks capacity and prevents over-registration
- Returns: { success: true, message: "Registered successfully!" }

POST /api/events/:eventId/unregister
- Supports: Workshop, Trip, Conference ← UPDATED
- Removes user from participants array
- Returns: { success: true, message: "Unregistered successfully!" }
```

### Conference Endpoints
```
POST /api/conferences
- Now requires 'capacity' field
- Validates: capacity >= 1
- Initializes participants as empty array

PUT /api/conferences/:conferenceId
- Allows updating capacity
- Only conference owner can update
```

## Event Types Comparison

| Event Type | Supports Registration? | Has Capacity? | Has Participants? |
|------------|------------------------|---------------|-------------------|
| Workshop | ✅ Yes | ✅ Yes | ✅ Yes |
| Trip | ✅ Yes | ✅ Yes | ✅ Yes |
| Conference | ✅ Yes (NEW) | ✅ Yes (NEW) | ✅ Yes (NEW) |
| Bazaar | ❌ No | ❌ No | ❌ No |
| Booth | ❌ No | ❌ No | ❌ No |

## Registration Rules

### Who Can Register?
- ✅ Student
- ✅ Staff
- ✅ TA
- ✅ Professor
- ❌ Events Office
- ❌ Admin
- ❌ Vendor

### Registration Checks
1. ✅ User must be authenticated
2. ✅ User must have allowed role
3. ✅ Conference must exist
4. ✅ Conference must be upcoming (not past)
5. ✅ User must not be already registered
6. ✅ Conference must have available capacity
7. ✅ Registration deadline must not have passed

## UI/UX Highlights

### Conference Card in "My Conferences"
```
┌───────────────────────────────────┐
│ AI Summit 2025                    │
│ Cairo, Egypt                      │
│                                   │
│ Start: Nov 15, 2025 9:00 AM      │
│ End: Nov 17, 2025 6:00 PM        │
│ Capacity: 45 / 100 participants  │ ← NEW
│ Budget: $50,000                   │
│ Funding: GUC                      │
│                                   │
│ Visit Conference Website →        │
│                                   │
│ [Edit] [Delete]                   │
└───────────────────────────────────┘
```

### Conference Card in Events Page
```
┌───────────────────────────────────┐
│ AI Summit 2025                    │
│ CONFERENCE                        │
│                                   │
│ Description...                    │
│                                   │
│ Conference Details                │
│ ┌─────────────────────────────┐  │
│ │ Capacity                    │  │
│ │ 45 / 100 participants       │  │ ← NEW
│ └─────────────────────────────┘  │
│                                   │
│ [📋 Register Now]                 │ ← NEW
└───────────────────────────────────┘
```

## Testing Checklist

### Events Office Testing
- [ ] Create conference with capacity field (required)
- [ ] Verify capacity appears on conference card
- [ ] Edit conference and update capacity
- [ ] Verify participant count updates as users register
- [ ] Check capacity validation (min: 1)

### Student/Staff/TA/Professor Testing
- [ ] View conference in Events page
- [ ] See "Register Now" button (if not full)
- [ ] Click register and verify success
- [ ] See participant count increment
- [ ] Click "Unregister" and verify
- [ ] See participant count decrement
- [ ] Try registering for full conference (should fail)
- [ ] Try registering twice (should fail)

### Capacity Limit Testing
- [ ] Create conference with capacity 2
- [ ] Register 2 users
- [ ] Verify 3rd user sees "Event is full"
- [ ] Unregister 1 user
- [ ] Verify 3rd user can now register

## Migration Notes

### Existing Conferences
If you have existing conferences in the database without capacity and participants fields:
- They will fail validation when users try to register
- Events Office should edit each conference to add capacity
- Or run a migration script to add default capacity

### Migration Script Example
```javascript
// Run this in MongoDB shell or migration tool
db.events.updateMany(
  { eventType: 'conference', capacity: { $exists: false } },
  { 
    $set: { 
      capacity: 100,        // Default capacity
      participants: []      // Empty participants array
    } 
  }
);
```

## Summary

✅ **Conferences now support user registration**  
✅ **Capacity field required for new conferences**  
✅ **Participant tracking enabled**  
✅ **Registration buttons appear for allowed roles**  
✅ **Capacity limits enforced**  
✅ **Participant count displayed**  
✅ **Full registration/unregistration workflow**  

The conference feature is now **complete** with full registration support, matching the functionality of workshops and trips! 🎉
