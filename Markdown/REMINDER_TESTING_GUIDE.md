# Event Reminder & Admin Notification Testing Guide

## ✅ Completed Implementation

### 1. Event DateTime Support
All event creation and edit forms now support **datetime-local** inputs, allowing users to specify exact times (not just dates) for events. This enables proper testing of the event reminder notification system.

### Forms Updated:
- ✅ **WorkshopCreate.tsx** - Start/End Date & Time, Registration Deadline
- ✅ **CreateBazaar.tsx** - Already had datetime-local support
- ✅ **EditBazaar.tsx** - Start/End Date & Time, Registration Deadline
- ✅ **ManageTrips.tsx** - Already had datetime-local support
- ✅ **MyConferences.tsx** - Already had datetime-local support
- ✅ **SessionManagement.tsx** - Already had datetime-local support

### 2. Admin Notification System
- ✅ **Admin Dashboard** - Now includes NotificationCenter component
- ✅ **Vendor Request Notifications** - Admins receive notifications for pending vendor booth/bazaar requests
- ✅ **Auto-Navigation** - Clicking vendor notifications navigates to `/admin/vendor-requests`
- ✅ **Badge Count** - Shows combined count of event reminders + vendor requests + loyalty programs

---

## 📋 Testing the Systems

### System 1: Event Reminder Notifications

The reminder system creates notifications for registered users at:
- **1 day before** event start (23-24 hours)
- **1 hour before** event start (59-60 minutes)

### Prerequisites:
- Backend server running on `http://localhost:4000`
- Frontend running on `http://localhost:5173` (or your Vite port)
- MongoDB connected with proper Notification schema
- `reminderScheduler.js` running (starts automatically with backend)

---

## 🧪 Test Procedure

### Test 1: 1-Hour Reminder (Quick Test)

**Step 1: Create Event with Time**
1. Login as **Professor** (for workshop) or **Events Office** (for trip/bazaar/conference)
2. Navigate to event creation page
3. Fill in event details:
   - **Event Name**: "Test Workshop 1Hr"
   - **Start Date & Time**: Set to **current time + 1 hour 5 minutes**
     - Example: If now is 2:30 PM, set to 3:35 PM today
   - **End Date & Time**: Set to start time + 1 hour
   - **Registration Deadline**: Set to current time + 5 minutes
   - **Capacity**: 50
   - **Location**: "Test Room 101"
   - **Price**: 0 (free)
4. Click **Create Workshop/Event**

**Step 2: Register for Event**
1. Logout and login as **Student/Staff/TA/Professor** (depending on event type)
2. Navigate to **Events** page
3. Find "Test Workshop 1Hr"
4. Click **Register** and confirm
5. Verify registration success

**Step 3: Wait for Reminder**
1. Wait **5-6 minutes** for the scheduler to run (runs every 60 seconds)
2. The event will now be 59-60 minutes away
3. Check the **notification bell** icon in the header
4. You should see:
   - Badge showing **1 unread notification**
   - Notification: "Event 'Test Workshop 1Hr' starts in 1 hour"
   - Type: `event_reminder_1hour`

**Step 4: Test Notification Actions**
1. Click on the notification
2. Verify:
   - ✅ Notification marked as read (badge count decreases)
   - ✅ Navigates to `/events` page
   - ✅ Notification still visible in list but marked read

**Expected Results:**
- ✅ 1-hour reminder notification created within 5-6 minutes
- ✅ Badge shows correct count
- ✅ Click marks as read and navigates
- ✅ Duplicate reminder NOT created on next scheduler run (due to unique index)

---

### Test 2: 1-Day Reminder (Long Test)

**Step 1: Create Event**
1. Login as **Professor** or **Events Office**
2. Create event with:
   - **Event Name**: "Test Conference 1Day"
   - **Start Date & Time**: Set to **tomorrow at current time + 5 minutes**
     - Example: If now is Monday 2:30 PM, set to Tuesday 2:35 PM
   - **End Date & Time**: Start time + 2 hours
   - **Registration Deadline**: Current time + 10 minutes
3. Create event

**Step 2: Register**
1. Login as **Student** (or applicable role)
2. Register for "Test Conference 1Day"

**Step 3: Wait for Reminder**
1. Wait **5-10 minutes** for scheduler to detect the event
2. Event is now 23-24 hours away
3. Check notification bell
4. Should see: "Event 'Test Conference 1Day' starts in 1 day"

**Expected Results:**
- ✅ 1-day reminder created within 10 minutes
- ✅ Notification type: `event_reminder_1day`
- ✅ Same click behavior as 1-hour test

---

### System 2: Admin Vendor Notification System

The admin notification system creates notifications for admin users when:
- **New vendor booth/bazaar requests** are submitted

**Step 1: Login as Admin**
1. Login with admin credentials
2. Navigate to Admin Dashboard
3. Verify NotificationCenter (bell icon) appears in header

**Step 2: Create Bazaar Event (as Events Office)**
1. Login as **Events Office** user
2. Navigate to "Create Bazaar"
3. Create a bazaar event:
   - **Event Name**: "Test Bazaar"
   - **Start Date & Time**: Tomorrow at 2:00 PM
   - **End Date & Time**: Tomorrow at 6:00 PM
   - **Location**: "Main Hall"
   - **Registration Deadline**: Tomorrow at 12:00 PM
4. Click **Create Bazaar**

**Step 3: Submit Vendor Request (as Vendor)**
1. Logout and visit vendor application page: `http://localhost:5173/vendor/apply`
2. Fill in vendor application:
   - **Company Name**: "Test Vendor Co"
   - **Email**: "vendor@test.com"
   - **Contact Phone**: "123-456-7890"
   - **Booth Size**: 2x2 or 4x4
   - **Event**: Select "Test Bazaar"
   - **Attendees**: Add at least one attendee with name, email, phone
3. Submit application

**Step 4: Check Admin Notifications**
1. Login as **Admin** user
2. Check notification bell in dashboard
3. You should see:
   - Badge showing **1 unread notification**
   - Notification: "New vendor participation request from Test Vendor Co for Test Bazaar"
   - Type: `vendor_request_pending`
   - Yellow badge labeled "🏪 Vendor Booth Request"

**Step 5: Test Notification Actions**
1. Click on the vendor notification
2. Verify:
   - ✅ Notification marked as read (badge count decreases)
   - ✅ Navigates to `/admin/vendor-requests` page
   - ✅ Vendor request visible in the list

**Step 6: Test Filter Tab**
1. Click notification bell again
2. Click "Vendor Booths" filter tab
3. Verify:
   - ✅ Only vendor request notifications shown
   - ✅ Count displayed next to tab label

**Expected Results:**
- ✅ Admin receives notification immediately when vendor submits request
- ✅ Badge shows correct count
- ✅ Click marks as read and navigates to vendor requests page
- ✅ Separate filter tab for vendor notifications
- ✅ All active admin users receive the notification

---

## 🔍 Debugging

### Check Backend Logs

**Event Reminders:**
Look for these messages in the backend console:
```
✅ Created reminders - 1-day: X, 1-hour: Y
```

**Vendor Notifications:**
Look for these messages when vendor submits request:
```
Created N vendor request notifications for vendor_request_pending
```

### Check MongoDB Directly
```javascript
// Connect to MongoDB
use event_horizon_db

// Check event reminder notifications
db.notifications.find({
  type: { $in: ['event_reminder_1day', 'event_reminder_1hour'] }
}).pretty()

// Check vendor request notifications
db.notifications.find({
  type: { $in: ['vendor_request_pending', 'vendor_request_approved', 'vendor_request_rejected'] }
}).pretty()

// Check for duplicates
db.notifications.aggregate([
  { $match: { type: /event_reminder/ } },
  { $group: { _id: { user: "$user", event: "$event", type: "$type" }, count: { $sum: 1 } } },
  { $match: { count: { $gt: 1 } } }
])
```

### Manual Trigger (Admin Only)
```bash
# Trigger reminder creation manually
curl -X POST http://localhost:4000/api/notifications/trigger-reminders \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Frontend Console
Check browser console for:
```
Badge count loaded: X
Notification clicked: {...}
Navigating to: /events (for event reminders)
Navigating to: /admin/vendor-requests (for vendor notifications)
```

---

## 🐛 Common Issues

### Issue: Badge Not Showing
- **Check**: API returns `unreadCount` field
- **Fix**: Verify `notificationController.js` returns `{ unreadCount: count }`
- **Fix**: Frontend accesses `result.unreadCount` not `result.count`

### Issue: Admin Not Seeing Notifications
- **Check**: User role is 'admin' in database
- **Check**: User status is 'active' (not 'blocked')
- **Check**: Backend logs show "Created N vendor request notifications"
- **Fix**: Verify `User.find({ role: { $in: ['admin', 'events_office'] }, status: 'active' })` returns admin users

### Issue: No Reminders Created
- **Check**: Backend logs show scheduler running?
- **Check**: Event `startTime` is within time window?
- **Check**: Event `status` is 'published' and `archived` is false?
- **Check**: User is in `event.participants` array?

### Issue: Admin Can't Navigate to Vendor Requests
- **Check**: Route `/admin/vendor-requests` exists in `routes/index.tsx`
- **Check**: `VendorRequests` component imported properly
- **Check**: `RequireAdmin` wrapper applied to route
- **Fix**: Verify `navigate('/admin/vendor-requests')` is called on click

### Issue: Duplicate Reminders
- **Check**: MongoDB has unique index on `{user, event, type}`
- **Fix**: Run in MongoDB:
  ```javascript
  db.notifications.createIndex(
    { user: 1, event: 1, type: 1 },
    { unique: true, sparse: true }
  )
  ```

### Issue: Navigation Not Working
- **Check**: `handleNotificationClick` calls `navigate('/events')`
- **Check**: Import `useNavigate` from 'react-router-dom'
- **Fix**: Verify `navigate` is called, not `window.location.href`

---

## 📊 Expected Behavior Summary

| Time Until Event | Reminder Type | Notification Message | Trigger Window |
|------------------|---------------|----------------------|----------------|
| 23-24 hours | `event_reminder_1day` | "Event '...' starts in 1 day" | Every 60 seconds |
| 59-60 minutes | `event_reminder_1hour` | "Event '...' starts in 1 hour" | Every 60 seconds |

**Scheduler Details:**
- Runs every **60 seconds**
- Queries events with `startTime` in specific windows
- Checks for existing reminders before creating
- Only creates for `status: 'published'` and `archived: false`
- Only creates for users in `event.participants`

---

## ✅ Verification Checklist

### Event Reminder System
- [ ] All event forms use `type="datetime-local"` inputs
- [ ] Can create events with specific hours and minutes
- [ ] Scheduler logs show "✅ Created reminders" messages
- [ ] Notification badge shows correct unread count
- [ ] Clicking notification marks it as read
- [ ] Clicking event notification navigates to `/events`
- [ ] No duplicate reminders created (unique index enforced)
- [ ] 1-hour reminder test completes in ~6 minutes
- [ ] 1-day reminder test completes in ~10 minutes

### Admin Notification System
- [ ] Admin dashboard shows NotificationCenter component
- [ ] Vendor request notifications appear for admin users
- [ ] Badge count includes vendor requests
- [ ] Clicking vendor notification marks it as read
- [ ] Clicking vendor notification navigates to `/admin/vendor-requests`
- [ ] Notification filter shows "Vendor Booths" tab
- [ ] New vendor requests trigger notifications immediately

---

## 🎯 Success Criteria

### Event Reminder System
The reminder system is working correctly when:
1. ✅ Events can be created with precise times (hours + minutes)
2. ✅ Users registered for events receive timely notifications
3. ✅ Notifications appear in the notification center dropdown
4. ✅ Badge shows correct unread count
5. ✅ Clicking notifications marks them read and navigates appropriately
6. ✅ No duplicate reminders are created for the same user+event+type
7. ✅ System scales to handle multiple events and users

### Admin Notification System
The admin notification system is working correctly when:
1. ✅ Admins can see notification bell in dashboard
2. ✅ New vendor booth/bazaar requests create notifications for all active admin users
3. ✅ Badge shows count of unread vendor requests
4. ✅ Clicking vendor notification navigates to vendor requests page
5. ✅ Notifications marked as read when clicked
6. ✅ Filter tabs allow viewing vendor requests separately

---

## 📝 Notes

- **Filter Dates**: Date inputs in `Events.tsx`, `SalesReport.tsx`, and `EventAttendeesReport.tsx` remain as `type="date"` because they are for filtering/searching, not event creation
- **Court Schedules**: Uses separate `type="date"` and `type="time"` inputs, which is fine for that use case
- **Backward Compatibility**: Editing existing events without times will default to midnight (00:00) if not specified
- **Timezone**: All times are in local timezone of the browser/server
- **Admin Scope**: Admins only receive vendor request notifications, not event reminders (those go to users registered for events)

---

## 🚀 Next Steps

After testing, consider:
1. Add email reminders in addition to in-app notifications
2. Add custom reminder times (e.g., 2 hours, 12 hours before)
3. Add reminder preferences per user
4. Add SMS reminders for urgent events
5. Add recurring event support with recurring reminders
