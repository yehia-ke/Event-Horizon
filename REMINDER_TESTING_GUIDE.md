# Event Reminder Testing Guide

## ✅ Completed Implementation

All event creation and edit forms now support **datetime-local** inputs, allowing users to specify exact times (not just dates) for events. This enables proper testing of the event reminder notification system.

### Forms Updated:
- ✅ **WorkshopCreate.tsx** - Start/End Date & Time, Registration Deadline
- ✅ **CreateBazaar.tsx** - Already had datetime-local support
- ✅ **EditBazaar.tsx** - Start/End Date & Time, Registration Deadline
- ✅ **ManageTrips.tsx** - Already had datetime-local support
- ✅ **MyConferences.tsx** - Already had datetime-local support
- ✅ **SessionManagement.tsx** - Already had datetime-local support

---

## 📋 Testing the Reminder System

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

## 🔍 Debugging

### Check Backend Logs
Look for these messages in the backend console:
```
✅ Created reminders - 1-day: X, 1-hour: Y
```

### Check MongoDB Directly
```javascript
// Connect to MongoDB
use event_horizon_db

// Check notifications
db.notifications.find({
  type: { $in: ['event_reminder_1day', 'event_reminder_1hour'] }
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
Navigating to: /events
```

---

## 🐛 Common Issues

### Issue: Badge Not Showing
- **Check**: API returns `unreadCount` field
- **Fix**: Verify `notificationController.js` returns `{ unreadCount: count }`
- **Fix**: Frontend accesses `result.unreadCount` not `result.count`

### Issue: No Reminders Created
- **Check**: Backend logs show scheduler running?
- **Check**: Event `startTime` is within time window?
- **Check**: Event `status` is 'published' and `archived` is false?
- **Check**: User is in `event.participants` array?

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

- [ ] All event forms use `type="datetime-local"` inputs
- [ ] Can create events with specific hours and minutes
- [ ] Scheduler logs show "✅ Created reminders" messages
- [ ] Notification badge shows correct unread count
- [ ] Clicking notification marks it as read
- [ ] Clicking notification navigates to `/events`
- [ ] No duplicate reminders created (unique index enforced)
- [ ] 1-hour reminder test completes in ~6 minutes
- [ ] 1-day reminder test completes in ~10 minutes

---

## 🎯 Success Criteria

The reminder system is working correctly when:
1. ✅ Events can be created with precise times (hours + minutes)
2. ✅ Users registered for events receive timely notifications
3. ✅ Notifications appear in the notification center dropdown
4. ✅ Badge shows correct unread count
5. ✅ Clicking notifications marks them read and navigates appropriately
6. ✅ No duplicate reminders are created for the same user+event+type
7. ✅ System scales to handle multiple events and users

---

## 📝 Notes

- **Filter Dates**: Date inputs in `Events.tsx`, `SalesReport.tsx`, and `EventAttendeesReport.tsx` remain as `type="date"` because they are for filtering/searching, not event creation
- **Court Schedules**: Uses separate `type="date"` and `type="time"` inputs, which is fine for that use case
- **Backward Compatibility**: Editing existing events without times will default to midnight (00:00) if not specified
- **Timezone**: All times are in local timezone of the browser/server

---

## 🚀 Next Steps

After testing, consider:
1. Add email reminders in addition to in-app notifications
2. Add custom reminder times (e.g., 2 hours, 12 hours before)
3. Add reminder preferences per user
4. Add SMS reminders for urgent events
5. Add recurring event support with recurring reminders
