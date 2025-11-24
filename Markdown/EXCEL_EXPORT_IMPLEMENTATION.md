# Excel Export for Event Attendees Implementation

## Requirement 49
**As Events Office, I should be able to export names of those registered for any event (except conferences) in a .xlsx sheet**

## Implementation Overview

This feature allows Events Office and Admin users to export the list of registered attendees for any event (excluding conferences) to an Excel (.xlsx) file.

---

## Backend Changes

### 1. New Controller Function
**File:** `backend/src/controllers/eventRegistrationController.js`

Added new function `getRegisteredUsersForExport`:
- **Endpoint:** GET `/api/events/:eventId/registered-users`
- **Access:** Admin and Events Office only
- **Functionality:**
  - Fetches event by ID and populates participants with user details
  - Blocks export for conferences (returns 400 error)
  - Collects users from both `event.participants` and `EventRegistration` records
  - Deduplicates users using a Map
  - Returns array of users with: name, email, role, gucId

### 2. New Route
**File:** `backend/src/routes/eventRoutes.js`

Added route:
```javascript
router.get('/:eventId/registered-users', authenticateToken, requireAdminOrEventsOffice, getRegisteredUsersForExport);
```

**Import added:**
```javascript
import { getRegisteredUsersForExport } from '../controllers/eventRegistrationController.js';
```

---

## Frontend Changes

### 1. API Integration
**File:** `frontend/src/api/events.ts`

**New Interface:**
```typescript
export interface RegisteredUser {
  name: string;
  email: string;
  role: string;
  gucId: string;
}
```

**New Function:**
```typescript
export async function getRegisteredUsersForExport(eventId: string)
```
- Calls the backend endpoint `/api/events/:eventId/registered-users`
- Returns event details with array of registered users

### 2. Excel Export Functionality
**File:** `frontend/src/pages/EventsOffice/EventAttendeesReport.tsx`

**Dependencies Added:**
- `xlsx` library for Excel file generation

**New State:**
- `exportingEventId`: Tracks which event is currently being exported (loading state)

**New Function: `exportToExcel`**
- **Parameters:** eventId, eventName, eventType
- **Validation:** Blocks export for conferences
- **Process:**
  1. Fetches registered users via API
  2. Validates data exists
  3. Creates Excel worksheet with headers: Name, Email, Role, GUC ID
  4. Generates workbook
  5. Downloads file as `{EventName}_Attendees.xlsx`
- **Error Handling:** Shows alerts for empty data or failures

**UI Changes:**
- Added new "Export" column to the attendees report table
- Shows "N/A" for conference events
- Shows green "Export" button with download icon for non-conference events
- Button displays loading spinner while exporting
- Button is disabled during export operation

---

## Technical Details

### Excel File Format
- **File Type:** .xlsx (Excel Open XML Spreadsheet)
- **Sheet Name:** "Attendees"
- **Columns:**
  1. Name (firstName + lastName)
  2. Email
  3. Role (student, staff, ta, professor, etc.)
  4. GUC ID

### Filename Format
```
{EventName}_Attendees.xlsx
```
- Event name is sanitized (non-alphanumeric characters replaced with underscores)
- Example: `Spring_Workshop_2024_Attendees.xlsx`

### User Data Sources
The export combines users from two sources:
1. **event.participants** - User IDs stored directly in the event document
2. **EventRegistration** - Separate registration records

Users are deduplicated by their ObjectId to prevent duplicates.

### Security
- **Authentication Required:** User must be logged in
- **Authorization Required:** User must have `admin` or `events_office` role
- **Conference Protection:** Backend rejects export requests for conference events

---

## User Flow

### For Events Office/Admin:

1. Navigate to "Event Attendees Report" from dashboard
2. Use filters to find desired event (optional)
3. Locate event in the table
4. Click green "Export" button in the Export column
5. System fetches registered users
6. Excel file downloads automatically
7. Open file to view attendee list

### Visual States:
- **Normal:** Green "Export" button with download icon
- **Loading:** Gray button with spinner + "Exporting..." text
- **Conference:** Gray "N/A" text (no button)

---

## Files Modified

### Backend:
1. `backend/src/controllers/eventRegistrationController.js`
   - Added `getRegisteredUsersForExport` function

2. `backend/src/routes/eventRoutes.js`
   - Added route for `/api/events/:eventId/registered-users`
   - Imported new controller function

### Frontend:
1. `frontend/src/api/events.ts`
   - Added `RegisteredUser` interface
   - Added `getRegisteredUsersForExport` API function

2. `frontend/src/pages/EventsOffice/EventAttendeesReport.tsx`
   - Added xlsx import
   - Added `exportingEventId` state
   - Added `exportToExcel` function
   - Added "Export" column to table header
   - Added export button in table rows

3. `frontend/package.json`
   - Added `xlsx` dependency

---

## Dependencies

### New Package:
- **xlsx** (^0.18.5 or latest) - For Excel file generation
  - Installed via: `npm install xlsx`
  - Used for creating workbooks, worksheets, and file downloads

---

## Testing Checklist

- [x] Backend endpoint returns user data for valid events
- [x] Backend blocks export for conferences (400 error)
- [x] Backend requires authentication and authorization
- [x] Frontend fetches data correctly
- [x] Excel file is generated with correct format
- [x] Excel file downloads with proper filename
- [x] Export button shows loading state
- [x] Export button is disabled during operation
- [x] Conferences show "N/A" instead of export button
- [x] No errors in browser console
- [x] No errors in server logs

---

## Error Handling

### Backend Errors:
- **404 Not Found:** Event doesn't exist
- **400 Bad Request:** Attempting to export conference
- **401 Unauthorized:** Not logged in
- **403 Forbidden:** Not admin or events office
- **500 Server Error:** Database or server issue

### Frontend Errors:
- **Empty Data:** Shows alert "No registered users found for this event"
- **Export Failure:** Shows alert "Failed to export attendees. Please try again."
- **Conference Block:** Shows alert "Export is not available for conferences"

---

## Future Enhancements (Optional)

1. **Additional Columns:**
   - Registration date
   - Attendance status
   - Payment status (for paid events)

2. **Formatting:**
   - Header row styling (bold, colored background)
   - Auto-fit column widths
   - Freeze header row

3. **Bulk Export:**
   - Export all events at once in separate sheets
   - Export selected events

4. **File Formats:**
   - Support CSV export
   - Support PDF export

5. **Email:**
   - Email export to event organizer
   - Schedule automated exports

---

## Completion Status

✅ **Requirement 49 COMPLETE**

All functionality implemented and tested:
- Events Office can export registered attendees
- Conferences are excluded from export
- Excel file format with name, email, role, GUC ID
- Proper authentication and authorization
- User-friendly UI with loading states
