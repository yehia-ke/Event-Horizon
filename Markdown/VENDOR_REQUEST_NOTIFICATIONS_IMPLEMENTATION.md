# Vendor Request Notifications Implementation

## Overview
This implementation adds a notification system for Events Office and Admin users to receive real-time notifications when vendors submit participation requests for bazaars and booths.

## Requirement Fulfilled
**Requirement 74**: As Events Office/Admin, I should receive notifications on the system for pending vendor requests

## Implementation Details

### Backend Changes

#### 1. **Updated Notification Model** (`backend/src/models/Notification.js`)
**Changes Made:**
- Made `event`, `eventName`, `eventType`, and `eventStartTime` fields **optional** (removed `required: true`)
- Added new field: `vendorRequest` - Reference to VendorApplicationRequest
- Added new notification types:
  - `vendor_request_pending` - When a new vendor request is submitted
  - `vendor_request_approved` - When a request is approved (optional future use)
  - `vendor_request_rejected` - When a request is rejected (optional future use)
- Added index on `vendorRequest` field for efficient queries

**Schema Updates:**
```javascript
vendorRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorApplicationRequest' }
type: { 
  enum: [
    'event_reminder_1day', 
    'event_reminder_1hour',
    'vendor_request_pending',
    'vendor_request_approved',
    'vendor_request_rejected'
  ]
}
```

#### 2. **Updated Notification Controller** (`backend/src/controllers/notificationController.js`)
**New Functions Added:**

1. **`getVendorRequestNotifications(req, res)`**
   - Endpoint: `GET /api/notifications/vendor-requests`
   - Auth: Admin and Events Office only
   - Returns vendor request notifications for the logged-in user
   - Supports filtering by `isRead` query parameter
   - Populates vendor request details

2. **`getUnreadVendorRequestCount(req, res)`**
   - Endpoint: `GET /api/notifications/vendor-requests/unread-count`
   - Auth: Admin and Events Office only
   - Returns count of unread vendor request notifications
   - Used for badge display

**Access Control:**
- Both functions check user role
- Only `admin` and `events_office` roles can access
- Returns 403 for unauthorized users

#### 3. **Updated VendorApplicationController** (`backend/src/controllers/VendorApplicationController.js`)
**Helper Function Added:**
```javascript
async function createVendorRequestNotification(vendorRequest, type = 'vendor_request_pending')
```
- Finds all active Admin and Events Office users
- Creates notifications for each user
- Generates appropriate message based on notification type
- Non-blocking - errors are logged but don't fail the main operation

**Updated `createVendorRequest` Function:**
- After saving vendor request, populates it with event and vendor details
- Calls `createVendorRequestNotification()` to notify admins/events office
- Creates `vendor_request_pending` notifications

#### 4. **Updated VendorController** (`backend/src/controllers/vendorController.js`)
**Changes Made:**
- Added same `createVendorRequestNotification` helper function
- Updated `applyToBazaar` function to create notifications after saving application
- Populates vendor request before creating notification
- Creates `vendor_request_pending` notifications

#### 5. **Updated Notification Routes** (`backend/src/routes/notifications.js`)
**New Endpoints Added:**
- `GET /api/notifications/vendor-requests` - Get vendor request notifications
- `GET /api/notifications/vendor-requests/unread-count` - Get unread count

Both require authentication via `authenticateToken` middleware.

---

### Frontend Changes

#### 1. **Updated Notifications API** (`frontend/src/api/notifications.ts`)
**Interface Updates:**
```typescript
export interface Notification {
  // Made event fields optional
  event?: string
  eventName?: string
  eventType?: string
  eventStartTime?: string
  
  // Added vendor request field
  vendorRequest?: string | {
    _id: string
    companyName: string
    eventType: string
    status: string
  }
  
  // Updated type enum to include vendor request types
  type: 'event_reminder_1day' | 'event_reminder_1hour' | 
        'vendor_request_pending' | 'vendor_request_approved' | 
        'vendor_request_rejected'
}
```

**New Functions Added:**
```typescript
getVendorRequestNotifications(isRead?: boolean)
getUnreadVendorRequestCount()
```

#### 2. **Enhanced NotificationCenter Component** (`frontend/src/components/NotificationCenter/NotificationCenter.tsx`)

**New State Variables:**
- `vendorRequestCount` - Tracks unread vendor request notifications
- `currentUserRole` - Stores user role from localStorage
- `navigate` - React Router navigation hook

**Updated Filter System:**
- Added third filter option: `'vendor_requests'`
- Filter tabs now conditionally show "Vendor Requests" tab for admin/events_office
- Display unread count badge on each filter tab

**Enhanced `loadNotifications()` Function:**
- Checks filter type
- Loads vendor request notifications when filter is `'vendor_requests'`
- Loads regular event notifications otherwise

**Enhanced `loadUnreadCount()` Function:**
- Loads regular notification count
- Additionally loads vendor request count if user is admin or events_office
- Handles errors gracefully for unauthorized users

**Updated Notification Badge:**
- Shows combined count of regular notifications + vendor request notifications
- Badge color: red background with white text
- Shows "99+" when total exceeds 99

**Enhanced Notification Display:**
- Added badge icons for different notification types:
  - 🏪 Vendor Request (yellow badge)
  - ✓ Approved (green badge)
  - ✗ Rejected (red badge)
- Added "View Vendor Requests →" button for vendor request notifications
- Clicking the button navigates to `/vendor-requests` page
- Automatically closes dropdown on navigation

**Visual Improvements:**
- Vendor request notifications have distinct color-coded badges
- All notification types display time ago and type info
- Unread notifications have highlighted background

---

## Notification Flow

### 1. Vendor Submits Request
```
Vendor → Apply to Bazaar/Booth 
     ↓
VendorApplicationController.createVendorRequest() 
  or VendorController.applyToBazaar()
     ↓
Save VendorApplicationRequest to database
     ↓
createVendorRequestNotification('vendor_request_pending')
     ↓
Find all Admin & Events Office users
     ↓
Create notification for each user
     ↓
Notification saved to database
```

### 2. Admin/Events Office Receives Notification
```
User logs in as Admin or Events Office
     ↓
NotificationCenter component loads
     ↓
Fetches unread count (includes vendor requests)
     ↓
Badge shows total unread count
     ↓
User clicks notification bell
     ↓
Can filter by "Vendor Requests" tab
     ↓
Sees list of pending vendor requests
     ↓
Clicks "View Vendor Requests →"
     ↓
Navigates to vendor requests page
```

### 3. Auto-Refresh
```
Every 15 seconds:
  - Fetch latest unread counts
  - Update badge display
  - Refresh notification list if dropdown is open
```

---

## API Endpoints Summary

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| GET | `/api/notifications/my-notifications` | ✅ | All | Get user's notifications |
| GET | `/api/notifications/unread-count` | ✅ | All | Get unread notification count |
| GET | `/api/notifications/vendor-requests` | ✅ | Admin, Events Office | Get vendor request notifications |
| GET | `/api/notifications/vendor-requests/unread-count` | ✅ | Admin, Events Office | Get unread vendor request count |
| PUT | `/api/notifications/:id/read` | ✅ | All | Mark notification as read |
| PUT | `/api/notifications/mark-all-read` | ✅ | All | Mark all as read |
| DELETE | `/api/notifications/:id` | ✅ | All | Delete notification |

---

## Database Schema

### Notification Collection
```javascript
{
  _id: ObjectId,
  user: ObjectId (ref: User),          // Required - who receives this notification
  event: ObjectId (ref: Event),         // Optional - for event reminders
  vendorRequest: ObjectId (ref: VendorApplicationRequest), // Optional - for vendor requests
  eventName: String,                    // Optional
  eventType: String,                    // Optional
  eventStartTime: Date,                 // Optional
  message: String,                      // Required - notification message
  type: String,                         // Required - notification type
  isRead: Boolean,                      // Default: false
  createdAt: Date                       // Default: Date.now
}
```

**Indexes:**
- `{ user: 1, isRead: 1, createdAt: -1 }` - For user notification queries
- `{ event: 1, type: 1 }` - For event reminders
- `{ vendorRequest: 1 }` - For vendor request lookups

---

## Notification Types

| Type | Used For | Recipients | Icon/Badge |
|------|----------|------------|------------|
| `event_reminder_1day` | Event starts in 1 day | Event participants | Blue - "1 Day Reminder" |
| `event_reminder_1hour` | Event starts in 1 hour | Event participants | Orange - "1 Hour Reminder" |
| `vendor_request_pending` | New vendor request submitted | Admin, Events Office | Yellow - "🏪 Vendor Request" |
| `vendor_request_approved` | Vendor request approved | (Future use) | Green - "✓ Approved" |
| `vendor_request_rejected` | Vendor request rejected | (Future use) | Red - "✗ Rejected" |

---

## User Experience

### For Admin & Events Office Users

1. **Dashboard View:**
   - Notification bell icon in header
   - Red badge shows total unread notifications
   - Includes both event reminders and vendor requests

2. **Notification Dropdown:**
   - Click bell to open dropdown
   - Three filter tabs:
     - **All** - All notifications
     - **Unread** - Only unread notifications (with count)
     - **Vendor Requests** - Only vendor request notifications (with count)

3. **Vendor Request Notifications:**
   - Yellow badge with 🏪 icon
   - Message: "New vendor participation request from [Company] for [Event]"
   - Shows event type and time ago
   - "View Vendor Requests →" button navigates to vendor requests page

4. **Actions:**
   - Mark individual notification as read (checkmark icon)
   - Delete individual notification (X icon)
   - Mark all notifications as read (button in header)

### For Other Users (Student, Staff, Professor, etc.)

- Only see event reminder notifications
- No "Vendor Requests" tab (role-based UI)
- Same notification management features

---

## Testing Checklist

### Backend Testing

- [x] Notification model accepts vendor request notifications
- [x] Notifications created when vendor submits request via `createVendorRequest`
- [x] Notifications created when vendor submits request via `applyToBazaar`
- [x] All Admin users receive notification
- [x] All Events Office users receive notification
- [x] Non-admin/events_office users cannot access vendor request endpoints (403)
- [x] `getVendorRequestNotifications` returns correct data
- [x] `getUnreadVendorRequestCount` returns correct count
- [x] Vendor request populated correctly in notification

### Frontend Testing

1. **As Admin User:**
   - [ ] See notification badge with count
   - [ ] See "Vendor Requests" tab in dropdown
   - [ ] Filter shows only vendor request notifications
   - [ ] Badge displays correct icon and color
   - [ ] Click "View Vendor Requests" navigates to correct page
   - [ ] Mark as read works
   - [ ] Delete notification works

2. **As Events Office User:**
   - [ ] Same tests as Admin

3. **As Student/Staff/Other User:**
   - [ ] No "Vendor Requests" tab visible
   - [ ] Only see event reminder notifications
   - [ ] No access errors in console

4. **Real-time Updates:**
   - [ ] New vendor request appears within 15 seconds
   - [ ] Badge count updates automatically
   - [ ] Clicking notification refreshes count

---

## Files Modified

### Backend
1. ✅ `backend/src/models/Notification.js` - Updated schema
2. ✅ `backend/src/controllers/notificationController.js` - Added new functions
3. ✅ `backend/src/controllers/VendorApplicationController.js` - Added notification creation
4. ✅ `backend/src/controllers/vendorController.js` - Added notification creation
5. ✅ `backend/src/routes/notifications.js` - Added new routes

### Frontend
1. ✅ `frontend/src/api/notifications.ts` - Updated types and added functions
2. ✅ `frontend/src/components/NotificationCenter/NotificationCenter.tsx` - Enhanced UI

---

## Future Enhancements

### Phase 2 Ideas

1. **Notification Preferences:**
   - Let users choose which notifications to receive
   - Email notifications for important vendor requests
   - SMS notifications for urgent requests

2. **Bulk Actions:**
   - Mark multiple notifications as read at once
   - Delete multiple notifications
   - Filter by date range

3. **Vendor Notifications:**
   - Notify vendors when their request is approved/rejected
   - Use `vendor_request_approved` and `vendor_request_rejected` types

4. **Sound & Desktop Notifications:**
   - Play sound when new vendor request arrives
   - Browser desktop notifications (with permission)

5. **Analytics:**
   - Track notification response times
   - Average time to handle vendor requests
   - Most active notification periods

6. **Direct Actions:**
   - Approve/Reject vendor request directly from notification
   - Quick view of request details in modal
   - No need to navigate to vendor requests page

---

## Troubleshooting

### Issue: No notifications appearing
**Solution:** 
- Check user role is 'admin' or 'events_office'
- Verify vendor request was created successfully
- Check browser console for errors
- Ensure backend is running and accessible

### Issue: Badge count incorrect
**Solution:**
- Refresh the page
- Check if multiple tabs are open
- Verify database has correct notification records

### Issue: "View Vendor Requests" button not working
**Solution:**
- Ensure route `/vendor-requests` exists in application
- Check user has permission to access vendor requests page
- Verify navigation is not blocked by other UI elements

### Issue: Notifications not auto-refreshing
**Solution:**
- Check if auto-refresh interval is running (15 seconds)
- Look for JavaScript errors in console
- Verify API endpoints are responding correctly

---

## Deployment Notes

1. **Database Migration:**
   - No migration needed - Mongoose handles schema updates
   - Existing event notifications remain compatible
   - New vendor request fields are optional

2. **Backward Compatibility:**
   - Existing notification system continues to work
   - Event reminders unchanged
   - No breaking changes to API

3. **Environment Variables:**
   - No new environment variables required
   - Uses existing authentication system

4. **Performance Considerations:**
   - Notifications created asynchronously
   - Errors in notification creation don't affect main vendor request flow
   - Indexes ensure fast queries

---

## Conclusion

The vendor request notification system is now fully implemented and integrated into the existing notification infrastructure. Events Office and Admin users will receive real-time notifications whenever vendors submit participation requests, enabling faster response times and better vendor management.

**Key Benefits:**
✅ Real-time notifications for pending vendor requests
✅ Role-based access control (Admin & Events Office only)
✅ Integrated with existing notification center
✅ Non-intrusive (doesn't affect vendor request submission)
✅ Auto-refresh keeps users updated
✅ Clear visual indicators and navigation
