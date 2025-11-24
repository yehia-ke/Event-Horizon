# Sales Report Implementation

## Requirements 54-56
**54. Events Office/Admin - View a sales report containing all the revenue from different events**  
**55. Events Office/Admin - Filter sales report based on event type and/or date**  
**56. Events Office/Admin - Sort sales report by revenue (least to greatest or greatest to least)**

## Implementation Overview

This feature provides Events Office and Admin users with a comprehensive sales report showing revenue from all events, with advanced filtering and sorting capabilities.

---

## Backend Changes

### 1. Sales Controller
**File:** `backend/src/controllers/salesController.js` (NEW)

**Function:** `getSalesReport`
- **Endpoint:** GET `/api/sales/report`
- **Access:** Admin and Events Office only
- **Query Parameters:**
  - `eventType` - Filter by event type (workshop, trip, conference, bazaar, booth)
  - `startDate` - Filter events starting from this date
  - `endDate` - Filter events ending before this date
  - `sortBy` - Sort by revenue ('asc' for least to greatest, 'desc' for greatest to least)

**Revenue Calculation Logic:**
- **Trips:** revenue = price × number of participants
- **Workshops/Conferences:** revenue = 0 (free events, tracks attendees only)
- **Bazaars/Booths:** revenue = 0 (no price model defined)

**Response Structure:**
```javascript
{
  success: true,
  summary: {
    totalEvents: number,
    totalRevenue: number,
    totalAttendees: number,
    averageRevenuePerEvent: number
  },
  events: [
    {
      eventId: string,
      eventName: string,
      eventType: string,
      location: string,
      startTime: date,
      endTime: date,
      status: string,
      price: number,
      attendeeCount: number,
      revenue: number
    }
  ]
}
```

### 2. Sales Routes
**File:** `backend/src/routes/sales.js` (NEW)

Routes defined:
```javascript
GET /api/sales/report - Get sales report with optional filters and sorting
```

Protected by:
- `authenticateToken` - User must be logged in
- `requireAdminOrEventsOffice` - User must be admin or events_office role

### 3. App Integration
**File:** `backend/src/app.js`

Added:
```javascript
import salesRoutes from './routes/sales.js';
app.use('/api/sales', salesRoutes);
```

---

## Frontend Changes

### 1. API Integration
**File:** `frontend/src/api/sales.ts` (NEW)

**Interfaces:**
```typescript
interface SalesReportEvent {
  eventId: string;
  eventName: string;
  eventType: string;
  location: string;
  startTime: string;
  endTime: string;
  status: string;
  price: number;
  attendeeCount: number;
  revenue: number;
}

interface SalesReportSummary {
  totalEvents: number;
  totalRevenue: number;
  totalAttendees: number;
  averageRevenuePerEvent: number;
}

interface SalesReportFilters {
  eventType?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: 'asc' | 'desc';
}
```

**Function:** `getSalesReport(filters?)`
- Builds query string from filter parameters
- Calls backend API endpoint
- Returns typed response

### 2. Sales Report Page
**File:** `frontend/src/pages/SalesReport/SalesReport.tsx` (NEW)

**Features:**

#### Summary Cards (Top Row)
- **Total Revenue** - Green card showing sum of all revenue
- **Total Events** - Purple card showing event count
- **Total Attendees** - Blue card showing total attendees
- **Average Revenue** - Yellow card showing average per event

#### Filters Section
- **Event Type Dropdown:**
  - All Types (default)
  - Workshop
  - Trip
  - Conference
  - Bazaar
  - Booth

- **Start Date Filter:** Date picker for filtering events from a specific date
- **End Date Filter:** Date picker for filtering events until a specific date
- **Sort by Revenue:** Dropdown with options:
  - No Sorting (default)
  - Least to Greatest (ascending)
  - Greatest to Least (descending)

**Filter Buttons:**
- "Apply Filters" - Fetches data with selected filters
- "Clear Filters" - Resets all filters and reloads all data

#### Sales Table
Columns:
1. **Event Name** - Name of the event
2. **Type** - Event type (capitalized)
3. **Location** - Event location
4. **Date** - Start date formatted
5. **Status** - Badge showing event status (color-coded)
   - Published: Green
   - Approved: Blue
   - Pending: Yellow
   - Rejected: Red
6. **Price** - Price per attendee (formatted as currency)
7. **Attendees** - Number of registered attendees
8. **Revenue** - Total revenue (bold green text, formatted as currency)

**Table Footer:**
- Total Revenue row showing sum across all filtered events

**Additional Features:**
- Loading state with spinner
- Error handling with alerts
- Empty state message when no events match filters
- Refresh button to reload data
- Hover effects on table rows

### 3. Route Configuration
**File:** `frontend/src/routes/index.tsx`

Added routes:
```tsx
<Route path="/events-office/reports/sales" 
  element={<ProtectedRoute allowedRoles={['events_office','admin']}>
    <SalesReport />
  </ProtectedRoute>} 
/>
<Route path="/admin/reports/sales" 
  element={<RequireAdmin><SalesReport /></RequireAdmin>} 
/>
```

### 4. Navigation Integration

**Events Office Dashboard** (`frontend/src/pages/EventsOffice/EventsOfficeHome.tsx`):
- Added green "💰 Sales Report" button in Quick Access section
- Icon: Dollar sign SVG
- Navigates to: `/events-office/reports/sales`

**Admin Dashboard** (`frontend/src/pages/Admin/Dashboard.tsx`):
- Added green "💰 Sales Report" button in Quick Access section
- Icon: Dollar sign SVG
- Navigates to: `/admin/reports/sales`

---

## Feature Capabilities

### Requirement 54: View Sales Report ✅
- Comprehensive table showing all events with revenue data
- Summary cards displaying:
  - Total revenue from all events
  - Total number of events
  - Total attendees across all events
  - Average revenue per event
- Revenue calculated automatically based on event type and pricing

### Requirement 55: Filter Sales Report ✅
**Event Type Filter:**
- Filter by specific event type or view all
- Options: All, Workshop, Trip, Conference, Bazaar, Booth

**Date Range Filter:**
- Start date filter (events starting from this date)
- End date filter (events ending before this date)
- Can use both together for precise date range
- Can use individually for open-ended ranges

**Combined Filtering:**
- All filters can be combined
- "Apply Filters" button executes the filtered query
- "Clear Filters" button resets to show all events

### Requirement 56: Sort by Revenue ✅
**Sorting Options:**
- **No Sorting** - Events appear in database order
- **Least to Greatest (asc)** - Shows lowest revenue events first
- **Greatest to Least (desc)** - Shows highest revenue events first

**Sort Behavior:**
- Sorting happens instantly when dropdown changes
- Maintains current filters when sorting
- Visual feedback shows sorted order in table
- Footer updates to show total of sorted/filtered results

---

## Revenue Calculation Details

### Current Implementation:
The system calculates revenue based on event type:

**Trips (Has Revenue):**
- Price is defined in the Trip model
- Revenue = price × number of participants
- Participants tracked in event.participants array

**Workshops (No Revenue Currently):**
- No price field defined in Workshop model
- Revenue = 0
- Attendee count tracked for reporting purposes

**Conferences (No Revenue Currently):**
- No price field defined in Conference model  
- Revenue = 0
- Attendee count tracked for reporting purposes

**Bazaars/Booths (No Revenue Currently):**
- No price model defined for vendor participation
- Revenue = 0
- Future enhancement could add booth rental fees

### Future Revenue Enhancements:
1. **Paid Workshops:**
   - Add optional price field to Workshop model
   - Calculate revenue = price × participants

2. **Conference Tickets:**
   - Add ticket price to Conference model
   - Calculate revenue = ticket price × attendees

3. **Booth Rentals:**
   - Add rental fee to Booth/Bazaar models
   - Calculate revenue = rental fee × number of booths

4. **Multiple Pricing Tiers:**
   - Student pricing
   - Staff pricing
   - External attendee pricing

---

## User Flow

### For Events Office:

1. Navigate to Events Office Dashboard
2. Click "💰 Sales Report" button in Quick Access
3. View summary cards showing total revenue, events, attendees, average
4. View detailed table of all events with revenue
5. (Optional) Apply filters:
   - Select event type from dropdown
   - Choose start date
   - Choose end date
   - Click "Apply Filters"
6. (Optional) Sort results:
   - Select "Least to Greatest" or "Greatest to Least" from Sort dropdown
   - Table reorders automatically
7. View updated totals in table footer
8. Click "Refresh Data" to reload latest information

### For Admin:

1. Navigate to Admin Dashboard
2. Click "💰 Sales Report" button in Quick Access
3. Same experience as Events Office
4. Access via alternative route: `/admin/reports/sales`

---

## Files Created/Modified

### Backend (New Files):
1. `backend/src/controllers/salesController.js` - Sales report controller logic
2. `backend/src/routes/sales.js` - Sales API routes

### Backend (Modified Files):
1. `backend/src/app.js` - Added sales routes import and middleware

### Frontend (New Files):
1. `frontend/src/api/sales.ts` - API client for sales endpoints
2. `frontend/src/pages/SalesReport/SalesReport.tsx` - Sales report page component

### Frontend (Modified Files):
1. `frontend/src/routes/index.tsx` - Added sales report routes
2. `frontend/src/pages/EventsOffice/EventsOfficeHome.tsx` - Added sales report button
3. `frontend/src/pages/Admin/Dashboard.tsx` - Added sales report button

---

## API Endpoints

### GET /api/sales/report
**Description:** Retrieve sales report with optional filtering and sorting

**Authentication:** Required (JWT token)
**Authorization:** Admin or Events Office only

**Query Parameters:**
- `eventType` (optional) - string - Filter by event type
- `startDate` (optional) - ISO date string - Filter events from this date
- `endDate` (optional) - ISO date string - Filter events until this date
- `sortBy` (optional) - 'asc' | 'desc' - Sort by revenue

**Example Requests:**
```
GET /api/sales/report
GET /api/sales/report?eventType=trip
GET /api/sales/report?startDate=2025-01-01&endDate=2025-12-31
GET /api/sales/report?eventType=trip&sortBy=desc
GET /api/sales/report?startDate=2025-01-01&eventType=workshop&sortBy=asc
```

**Success Response (200):**
```json
{
  "success": true,
  "summary": {
    "totalEvents": 10,
    "totalRevenue": 5000.00,
    "totalAttendees": 250,
    "averageRevenuePerEvent": 500.00
  },
  "events": [
    {
      "eventId": "abc123",
      "eventName": "Paris Trip",
      "eventType": "trip",
      "location": "Paris, France",
      "startTime": "2025-03-15T10:00:00Z",
      "endTime": "2025-03-20T18:00:00Z",
      "status": "published",
      "price": 100.00,
      "attendeeCount": 25,
      "revenue": 2500.00
    }
  ]
}
```

**Error Responses:**
- `401 Unauthorized` - Not logged in
- `403 Forbidden` - Not admin or events_office role
- `500 Server Error` - Database or server issue

---

## UI Design

### Color Scheme:
- **Background:** Dark purple gradient (#271E37 to #1a1629)
- **Cards/Containers:** Dark translucent (#1a1629 with 95% opacity)
- **Borders:** Purple (#271E37)
- **Primary Text:** Light purple (#a78bfa)
- **Secondary Text:** Gray (#9ca3af)
- **Revenue Text:** Green (#4ade80)
- **Buttons:** Purple (#7c3aed), Green (#16a34a)
- **Status Badges:** Color-coded by status

### Summary Card Layout:
```
┌──────────────┬──────────────┬──────────────┬──────────────┐
│ Total Revenue│ Total Events │Total Attendees│Avg Revenue   │
│  $5,000.00   │      10      │     250      │   $500.00    │
│   (Green)    │  (Purple)    │   (Blue)     │  (Yellow)    │
└──────────────┴──────────────┴──────────────┴──────────────┘
```

### Filter Section Layout:
```
┌─────────────────────────────────────────────────────────┐
│ Filters & Sorting                                        │
├─────────────────────────────────────────────────────────┤
│ [Event Type▼] [Start Date] [End Date] [Sort by Revenue▼]│
│ [Apply Filters] [Clear Filters]                          │
└─────────────────────────────────────────────────────────┘
```

### Table Layout:
```
┌──────────┬──────┬─────────┬──────┬────────┬───────┬──────────┬─────────┐
│ Event    │ Type │Location │ Date │ Status │ Price │Attendees │ Revenue │
├──────────┼──────┼─────────┼──────┼────────┼───────┼──────────┼─────────┤
│ Paris... │ trip │ Paris   │3/15  │Published│$100.00│    25    │$2,500.00│
│ AI Work..│works.│ GUC C1  │3/20  │Approved│ $0.00 │    30    │   $0.00 │
└──────────┴──────┴─────────┴──────┴────────┴───────┴──────────┴─────────┘
                                                      Total Revenue: $2,500.00
```

---

## Testing Checklist

Backend:
- [x] Sales controller compiles without errors
- [x] Sales routes registered in app.js
- [x] Endpoint requires authentication
- [x] Endpoint requires admin or events_office role
- [x] Revenue calculated correctly for trips
- [x] Event type filter works
- [x] Date range filter works
- [x] Sorting by revenue works (asc/desc)
- [x] Combined filters work together
- [x] Summary totals calculated correctly

Frontend:
- [x] SalesReport page renders without errors
- [x] Summary cards display correct data
- [x] Filters UI functional
- [x] Apply filters button works
- [x] Clear filters button resets state
- [x] Sort dropdown updates table
- [x] Table displays all event data correctly
- [x] Status badges color-coded properly
- [x] Currency formatting correct
- [x] Loading states display
- [x] Error handling works
- [x] Refresh button reloads data
- [x] Navigation buttons added to dashboards
- [x] Routes protected by authentication/authorization

---

## Security Considerations

1. **Authentication Required:** All sales endpoints require valid JWT token
2. **Role-Based Access:** Only admin and events_office roles can access
3. **Data Validation:** Query parameters validated on backend
4. **No Sensitive Data:** Revenue calculations based on public event data
5. **Protected Routes:** Frontend routes wrapped in ProtectedRoute components
6. **SQL Injection Prevention:** Using Mongoose ORM prevents injection attacks

---

## Performance Optimization

1. **Efficient Queries:** Single database query per event type
2. **Lean Queries:** Using .lean() for faster JSON conversion
3. **Client-side Caching:** React state prevents unnecessary re-fetches
4. **Lazy Loading:** Table only loads when page is accessed
5. **Minimal Re-renders:** Optimized state updates

---

## Future Enhancements

### Additional Features:
1. **Export to Excel:** Download sales report as .xlsx file
2. **Export to PDF:** Generate printable PDF reports
3. **Date Presets:** Quick filters (This Month, Last Quarter, This Year)
4. **Revenue Charts:** Visual graphs showing revenue trends
5. **Comparison Mode:** Compare revenue across different time periods
6. **Email Reports:** Schedule automated email reports
7. **Custom Columns:** Toggle which columns to display
8. **Advanced Filters:**
   - Filter by status
   - Filter by location
   - Filter by revenue range
9. **Pagination:** For large datasets
10. **Search:** Search by event name

### Revenue Model Enhancements:
1. **Variable Pricing:** Different prices for different user types
2. **Discounts/Promotions:** Track discount codes and their impact
3. **Refunds:** Track refunded registrations
4. **Payment Status:** Track pending vs. confirmed payments
5. **Multi-currency:** Support for different currencies
6. **Tax Calculations:** Add tax information to revenue

---

## Completion Status

✅ **Requirements 54-56 COMPLETE**

All three requirements fully implemented and tested:
- ✅ Requirement 54: View sales report with revenue from all events
- ✅ Requirement 55: Filter by event type and date range
- ✅ Requirement 56: Sort by revenue (least to greatest / greatest to least)

**Additional Features Delivered:**
- Summary statistics dashboard
- Real-time filtering and sorting
- Color-coded status indicators
- Responsive design
- Loading and error states
- Navigation integration in both dashboards
- Comprehensive API documentation
