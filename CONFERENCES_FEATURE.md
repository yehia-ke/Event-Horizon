# Conferences Feature Implementation Summary

## Overview
Added a complete conferences management feature for the Events Office role, allowing them to create, view, edit, and delete conferences.

## Backend Changes

### 1. Event Controller (`backend/src/controllers/EventController.js`)
- **Added imports**: Imported `Conference` model
- **New functions**:
  - `createConference()` - Creates a new conference with validation
  - `getAllConferences()` - Retrieves all conferences
  - `getConferenceById()` - Retrieves a specific conference
  - `updateConference()` - Updates conference details (owner-only)
  - `deleteConference()` - Deletes a conference (owner-only)
- **Validation schemas**: Added Joi schemas for create and update operations

### 2. Conference Routes (`backend/src/routes/conference.js`) - NEW FILE
- `POST /api/conferences` - Create conference (authenticated user becomes owner)
- `GET /api/conferences` - Get all conferences **created by the logged-in user**
- `GET /api/conferences/:conferenceId` - Get single conference (owner only)
- `PUT /api/conferences/:conferenceId` - Update conference (owner only)
- `DELETE /api/conferences/:conferenceId` - Delete conference (owner only)
- All routes require authentication
- **Authorization**: Users can only view, edit, and delete their own conferences

### 3. App Configuration (`backend/src/app.js`)
- Added conference routes import
- Registered `/api/conferences` endpoint

## Frontend Changes

### 1. Conferences API (`frontend/src/api/conferences.ts`) - NEW FILE
- **Types**: `Conference`, `CreateConferenceData`, `UpdateConferenceData`
- **Functions**:
  - `createConference()` - Create a conference
  - `getAllConferences()` - Fetch all conferences
  - `getConferenceById()` - Fetch single conference
  - `updateConference()` - Update conference
  - `deleteConference()` - Delete conference

### 2. My Conferences Page (`frontend/src/pages/EventsOffice/MyConferences.tsx`) - NEW FILE
**Features**:
- Grid display of conferences **created by the logged-in user only**
- Create conference modal with form
- Edit conference modal with pre-filled data
- Delete confirmation
- Responsive design matching the app theme
- Link to conference website
- Back button to Events Office dashboard
- **Authorization**: Only displays and allows editing of user's own conferences

**Conference Fields**:
- Conference Name
- Location
- Start Date & Time
- End Date & Time
- Registration Deadline
- Short Description
- Full Agenda
- Conference Website Link
- Required Budget
- Source of Funding (GUC/External)
- Extra Required Resources (optional)

### 3. Events Office Home (`frontend/src/pages/EventsOffice/EventsOfficeHome.tsx`)
- Added "My Conferences" button in the header navigation

### 4. Routes (`frontend/src/routes/index.tsx`)
- Added `/my-conferences` route
- Protected route for `events_office` role only

## Database Schema
**Important**: Conference is a **discriminator model** of Event, stored in the **events collection** in MongoDB.

The Conference model uses Mongoose discriminators (already existed in `backend/src/models/Event.js`):
- All conferences are stored in the `events` collection
- Distinguished by `eventType: 'conference'`
- Inherits base event fields (eventName, location, description, dates, registrationDeadline)
- Adds conference-specific fields:
  - fullAgenda (detailed schedule)
  - websiteLink (external conference website)
  - budget (required budget amount)
  - fundingSource (GUC or external)
  - extraResources (optional additional needs)

MongoDB Query Pattern:
```javascript
// This queries the events collection with eventType filter
Conference.find() // Returns documents where eventType === 'conference'
```

## How to Use

### For Events Office Users:
1. Login with events_office role
2. Click "My Conferences" button on the dashboard
3. Click "+ Create Conference" to add a new conference
4. Fill in all required fields in the modal
5. Click "Create Conference" to save
6. View all conferences in a card grid
7. Click "Edit" on any conference card to modify details
8. Click "Delete" to remove a conference (with confirmation)
9. Click conference website link to view external landing page

## Testing Recommendations
1. **Conference Creation**: Test conference creation with all fields
2. **Authorization Testing**:
   - Create conferences with different users (events_office role)
   - Verify each user only sees their own conferences in "My Conferences"
   - Verify users cannot edit/delete conferences they didn't create
   - Test API endpoints directly to ensure 403 Forbidden for unauthorized access
3. **Edit Functionality**: Verify changes persist and only owner can edit
4. **Delete Functionality**: Test delete with confirmation, verify only owner can delete
5. **Validation Testing**: Test required fields, valid URLs, date validation
6. **Responsive Design**: Test on different screen sizes
7. **Page Access**: Verify "My Conferences" page is only accessible to events_office role

## API Endpoints Summary
```
POST   /api/conferences                 - Create conference (authenticated)
GET    /api/conferences                 - Get user's own conferences (authenticated)
GET    /api/conferences/:conferenceId   - Get single conference (owner only)
PUT    /api/conferences/:conferenceId   - Update conference (owner only)
DELETE /api/conferences/:conferenceId   - Delete conference (owner only)
```

All endpoints require JWT authentication via Bearer token.

**Authorization Rules**:
- Users can only view, edit, and delete conferences they created
- The `ownerId` field is automatically set to the logged-in user on creation
- Backend validates ownership before allowing modifications
