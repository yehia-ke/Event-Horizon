# Registration Deadline Validation

## Overview
Added validation to ensure that the registration deadline for conferences cannot be set to a date/time that is on or after the event start time.

## Implementation Date
October 17, 2025

## Changes Made

### Backend Validation (`backend/src/controllers/EventController.js`)

#### 1. Create Conference Schema Validation
- **Location**: `createConferenceSchema` Joi validation
- **Change**: Added custom validation to ensure `registrationDeadline < startTime`
- **Error Message**: "Registration deadline must be before the event start time"

```javascript
.custom((value, helpers) => {
  if (value.registrationDeadline && value.startTime) {
    const deadline = new Date(value.registrationDeadline);
    const start = new Date(value.startTime);
    if (deadline >= start) {
      return helpers.error('any.invalid', { 
        message: 'Registration deadline must be before the event start time' 
      });
    }
  }
  return value;
});
```

#### 2. Update Conference Validation
- **Location**: `updateConference` function
- **Change**: Added validation that considers both new and existing values
- **Logic**: 
  - Uses new `registrationDeadline` if provided, otherwise uses existing value
  - Uses new `startTime` if provided, otherwise uses existing value
  - Validates the final combination

```javascript
const newDeadline = value.registrationDeadline ? new Date(value.registrationDeadline) : new Date(conference.registrationDeadline);
const newStartTime = value.startTime ? new Date(value.startTime) : new Date(conference.startTime);

if (newDeadline >= newStartTime) {
  return res.status(400).json({ 
    success: false, 
    message: 'Registration deadline must be before the event start time' 
  });
}
```

#### 3. Registration Deadline Check
- **Location**: `registerForEvent` function
- **Change**: Added validation to prevent registration after deadline has passed
- **Error Message**: "Registration deadline has passed for this event"

```javascript
if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
  return res.status(400).json({ 
    success: false, 
    message: 'Registration deadline has passed for this event' 
  });
}
```

### Frontend Validation (`frontend/src/pages/EventsOffice/MyConferences.tsx`)

#### 1. Create Conference Client-Side Validation
- **Location**: `handleCreateConference` function
- **Change**: Added date comparison before API call
- **User Feedback**: Alert dialog with clear error message

```typescript
const deadline = new Date(formData.registrationDeadline)
const startTime = new Date(formData.startTime)

if (deadline >= startTime) {
  alert('Registration deadline must be before the event start time')
  return
}
```

#### 2. Update Conference Client-Side Validation
- **Location**: `handleUpdateConference` function
- **Change**: Validates using final combined values (new + existing)
- **Logic**: Considers that user might only update one field

```typescript
const finalDeadline = formData.registrationDeadline || editingConference.registrationDeadline
const finalStartTime = formData.startTime || editingConference.startTime

const deadline = new Date(finalDeadline)
const startTime = new Date(finalStartTime)

if (deadline >= startTime) {
  alert('Registration deadline must be before the event start time')
  return
}
```

#### 3. HTML5 Input Validation
- **Location**: Both Create and Edit modals
- **Change**: Added `max` attribute to registration deadline input
- **Effect**: Browser prevents selecting dates after start time
- **Added Helper Text**: "Must be before event start time"

**Create Modal:**
```tsx
<input
  type="datetime-local"
  name="registrationDeadline"
  value={formData.registrationDeadline}
  onChange={handleInputChange}
  max={formData.startTime || undefined}
  required
  className="..."
/>
<p className="text-gray-400 text-sm mt-1">Must be before event start time</p>
```

**Edit Modal:**
```tsx
<input
  type="datetime-local"
  name="registrationDeadline"
  value={formData.registrationDeadline}
  onChange={handleInputChange}
  max={formData.startTime || undefined}
  required
  className="..."
/>
<p className="text-gray-400 text-sm mt-1">Must be before event start time</p>
```

## Validation Layers

The system now has **4 layers of validation**:

1. **HTML5 Browser Validation** (Immediate UX feedback)
   - `max` attribute prevents selecting invalid dates in the date picker
   
2. **Client-Side JavaScript Validation** (Before API call)
   - Checks dates before submitting to backend
   - Shows user-friendly alert messages
   
3. **Backend Joi Schema Validation** (On create)
   - Validates during conference creation
   - Returns 400 error with message
   
4. **Backend Business Logic Validation** (On update + registration)
   - Validates during conference updates with existing data considered
   - Blocks registration attempts after deadline has passed
   - Returns 400/403 errors with descriptive messages

## Error Messages

### Backend
- **400 Bad Request**: "Registration deadline must be before the event start time"
- **400 Bad Request**: "Registration deadline has passed for this event"

### Frontend
- **Alert Dialog**: "Registration deadline must be before the event start time"

## User Experience Flow

### Creating a Conference
1. User fills out form
2. User selects start time → registration deadline picker automatically limits to dates before start time
3. If user somehow bypasses HTML5 validation, JavaScript validation catches it
4. If both frontend checks are bypassed, backend validation rejects the request
5. User sees clear error message and can correct the issue

### Updating a Conference
1. User edits existing conference
2. Form pre-populates with existing values
3. If user changes start time → registration deadline max is updated dynamically
4. If user changes only registration deadline → validation uses existing start time
5. If user changes only start time → validation uses existing registration deadline
6. Multi-layer validation ensures data integrity

### Registering for an Event
1. User attempts to register
2. Backend checks if current date/time is before registration deadline
3. If deadline has passed, registration is rejected with error message
4. User sees notification that registration is closed

## Testing Checklist

### Create Conference
- [ ] Try to create conference with deadline = start time → Should be rejected
- [ ] Try to create conference with deadline > start time → Should be rejected
- [ ] Create conference with deadline < start time → Should succeed
- [ ] Try to select deadline after start time using date picker → Should be prevented by browser

### Update Conference
- [ ] Update only start time to be before existing deadline → Should be rejected
- [ ] Update only deadline to be after existing start time → Should be rejected
- [ ] Update start time to valid date (after deadline) → Should succeed
- [ ] Update deadline to valid date (before start time) → Should succeed
- [ ] Update both fields to valid values → Should succeed
- [ ] Update both fields to invalid values → Should be rejected

### Registration
- [ ] Try to register for event after deadline has passed → Should be rejected
- [ ] Register for event before deadline → Should succeed
- [ ] Register for event with no deadline set → Should succeed

## Related Files
- `backend/src/controllers/EventController.js` - Backend validation logic
- `frontend/src/pages/EventsOffice/MyConferences.tsx` - Frontend validation and UI
- `backend/src/models/Event.js` - Conference schema (no changes, already had registrationDeadline field)

## Database Impact
- **No migration needed** - This is validation-only change
- Existing conferences with invalid deadlines (if any) will remain in database
- Future creates/updates will enforce the rule

## Notes
- The validation uses `>=` comparison, meaning deadline MUST be strictly before start time (not equal)
- All date comparisons use JavaScript `Date` objects for consistency
- HTML5 `max` attribute provides best UX by preventing invalid selection upfront
- The validation works for both Workshop, Trip, and Conference event types (all have registrationDeadline field)
