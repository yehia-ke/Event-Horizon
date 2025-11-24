# Conference Authorization & Ownership

## Overview
The conferences feature implements **strict ownership controls** where users can only view, edit, and delete conferences they created.

## Authorization Rules

### 🔒 **Backend Authorization**

#### 1. Creating Conferences
```javascript
POST /api/conferences
```
- Requires authentication (JWT token)
- The `ownerId` is automatically set to the logged-in user
- User cannot specify a different owner

#### 2. Viewing Conferences
```javascript
GET /api/conferences
```
- Returns **only conferences created by the logged-in user**
- Query: `{ ownerId: userId }`
- Other users' conferences are not visible

```javascript
GET /api/conferences/:conferenceId
```
- Returns conference only if the logged-in user is the owner
- Returns `403 Forbidden` if user is not the owner
- Returns `404 Not Found` if conference doesn't exist

#### 3. Updating Conferences
```javascript
PUT /api/conferences/:conferenceId
```
- Only the conference owner can update
- Validates `conference.ownerId === userId`
- Returns `403 Forbidden` if not the owner
- User cannot change the `ownerId`

#### 4. Deleting Conferences
```javascript
DELETE /api/conferences/:conferenceId
```
- Only the conference owner can delete
- Validates `conference.ownerId === userId`
- Returns `403 Forbidden` if not the owner

### 🎨 **Frontend Behavior**

#### My Conferences Page (`/my-conferences`)
- Protected route: requires `events_office` role
- Shows only conferences created by the logged-in user
- Edit and Delete buttons work only on user's own conferences
- API automatically filters results by ownership

#### Events Office Dashboard
- "My Conferences" button routes to personal conferences page
- Each events_office user sees their own dashboard

## Security Implementation

### Backend (EventController.js)
```javascript
// Get all conferences for logged-in user
const conferences = await Conference.find({ ownerId: userId })

// Verify ownership before update/delete
if (conference.ownerId.toString() !== userId.toString()) {
  return res.status(403).json({ 
    success: false, 
    message: 'You are not authorized' 
  });
}
```

### Frontend (conferences.ts)
```typescript
// Automatically filters by logged-in user
export async function getAllConferences(): Promise<Conference[]> {
  // Returns only user's own conferences
  const response = await api<ConferencesResponse>('/api/conferences')
  return response.conferences
}
```

## Multi-User Scenario

### Example: Two Events Office Users

**User A (Alice)**
- Creates "AI Conference 2025"
- Creates "Tech Summit 2025"
- Sees only these 2 conferences in "My Conferences"
- Can edit/delete only these 2 conferences

**User B (Bob)**
- Creates "Data Science Workshop"
- Sees only this 1 conference in "My Conferences"
- Can edit/delete only this conference
- **Cannot see or modify Alice's conferences**

## Error Responses

### 401 Unauthorized
```json
{
  "message": "No token provided" or "Invalid token"
}
```
Occurs when: No JWT token or invalid token

### 403 Forbidden
```json
{
  "success": false,
  "message": "You are not authorized to update/delete/view this conference"
}
```
Occurs when: User tries to access/modify a conference they don't own

### 404 Not Found
```json
{
  "success": false,
  "message": "Conference not found"
}
```
Occurs when: Conference ID doesn't exist

## Database Query Examples

### Creating a Conference
```javascript
// User JWT contains userId: "507f1f77bcf86cd799439011"
const conference = new Conference({
  eventType: 'conference',
  ownerId: "507f1f77bcf86cd799439011", // Automatically set
  eventName: "Tech Conference 2025",
  // ... other fields
});
```

### Querying User's Conferences
```javascript
// MongoDB query
db.events.find({
  eventType: "conference",
  ownerId: ObjectId("507f1f77bcf86cd799439011")
})
```

### Result in MongoDB
```json
{
  "_id": "...",
  "eventType": "conference",
  "ownerId": "507f1f77bcf86cd799439011",
  "eventName": "Tech Conference 2025",
  "location": "Cairo, Egypt",
  // ... other fields
}
```

## Testing Authorization

### Test Cases

1. **User Can Create Conference**
   ```bash
   curl -X POST http://localhost:4000/api/conferences \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{"eventName":"Test Conference",...}'
   ```
   Expected: 201 Created

2. **User Can View Own Conferences**
   ```bash
   curl -X GET http://localhost:4000/api/conferences \
     -H "Authorization: Bearer <user_token>"
   ```
   Expected: 200 OK with user's conferences only

3. **User Cannot Edit Other's Conference**
   ```bash
   curl -X PUT http://localhost:4000/api/conferences/<other_user_conference_id> \
     -H "Authorization: Bearer <user_token>" \
     -H "Content-Type: application/json" \
     -d '{"eventName":"Hacked Name"}'
   ```
   Expected: 403 Forbidden

4. **User Cannot Delete Other's Conference**
   ```bash
   curl -X DELETE http://localhost:4000/api/conferences/<other_user_conference_id> \
     -H "Authorization: Bearer <user_token>"
   ```
   Expected: 403 Forbidden

5. **Unauthenticated Request Fails**
   ```bash
   curl -X GET http://localhost:4000/api/conferences
   ```
   Expected: 401 Unauthorized

## Best Practices Implemented

✅ **Principle of Least Privilege**: Users only see and modify their own data  
✅ **Server-Side Validation**: Authorization checked on every request  
✅ **Automatic Owner Assignment**: ownerId set from JWT, not client input  
✅ **Consistent Error Messages**: Clear 401/403/404 responses  
✅ **Query Filtering**: Database queries filtered by owner  
✅ **Frontend-Backend Consistency**: Both layers enforce ownership  

## Summary

The conferences feature ensures complete data isolation between users:
- ✅ Users only create conferences they own
- ✅ Users only see conferences they created
- ✅ Users only edit conferences they own
- ✅ Users only delete conferences they own
- ✅ No cross-user data leakage
- ✅ Protected at both frontend and backend layers
