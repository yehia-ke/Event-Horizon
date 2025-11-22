# Vendor Document Upload at Registration

## Overview
Vendors must now upload a tax card and company logo during **registration/signup** to prove company validity. These documents are stored with the vendor's user account, not with event applications.

## Backend Changes

### 1. Dependencies
- **Installed**: `multer` package for handling multipart/form-data file uploads

### 2. Model Updates

**File**: `backend/src/models/User.js`
- Updated `Vendor` discriminator schema to include:
  - `taxCard` field (String) - stores file path of uploaded tax card
  - `logo` field (String) - stores file path of uploaded company logo

### 3. Middleware

**File**: `backend/src/middleware/upload.js`
- Created multer storage configuration for vendor documents
- Files stored in `backend/uploads/vendor-documents/`
- Accepts: JPEG, PNG, GIF, PDF files
- Maximum file size: 5MB per file
- Unique filenames with timestamp and random string
- Exports `vendorDocumentUpload` middleware for handling both tax card and logo

### 4. Controller Updates

**File**: `backend/src/controllers/authController.js`
- Updated `register` function to:
  - Handle file uploads from `req.files` for vendor role
  - Store file paths in vendor user document
  - Support optional `contactPhone` and `businessDescription` fields

### 5. Route Updates

**File**: `backend/src/routes/auth.js`
- Added `vendorDocumentUpload` middleware to POST `/register` route
- Middleware only processes files for vendor registrations
- Other roles (student, staff, etc.) unaffected by file upload middleware

### 6. Static File Serving

**File**: `backend/src/app.js`
- Added static file serving for `/uploads` directory
- Uploaded documents accessible at `http://localhost:<port>/uploads/vendor-documents/<filename>`

## Frontend Changes

### 1. Vendor Registration Form

**File**: `frontend/src/pages/Signup/Signup.tsx`

**State Management**:
- Added `contactPhone` state (string) - optional vendor contact phone
- Added `businessDescription` state (string) - optional business description
- Added `taxCard` state (File | null) - required tax card file
- Added `logo` state (File | null) - required logo file
- Added `taxCardPreview` state (string) - image preview for tax card
- Added `logoPreview` state (string) - image preview for logo

**File Handlers**:
- `handleTaxCardChange`: Handles tax card file selection with preview
- `handleLogoChange`: Handles logo file selection with preview

**Form Updates**:
- Added contact phone input (optional)
- Added business description textarea (optional)
- Added tax card upload input (required, accepts images and PDFs)
- Added logo upload input (required, accepts images only)
- Shows image preview when available
- Shows filename for non-image files (PDFs)
- Both tax card and logo marked as required fields
- Updated form submission to use FormData for vendor registrations

**Validation**:
- Updated `validateFields` function to require tax card and logo for vendors
- Error messages displayed if files not selected

### 2. API Updates

**File**: `frontend/src/api/auth.ts`
- Updated `registerWithoutLogin` function to accept both JSON and FormData
- Automatically detects FormData and omits Content-Type header (browser sets with boundary)
- JSON submissions work as before for non-vendor roles

## Usage

### For Vendors (Registration)

1. Navigate to signup page and select "Vendor" role
2. Fill in required fields:
   - Company name
   - First name
   - Last name
   - Email
   - Password
3. Fill in optional fields:
   - Contact phone
   - Business description
4. **Upload Tax Card** (Required): Click "Choose File" and select tax card document (image or PDF)
5. **Upload Logo** (Required): Click "Choose File" and select company logo (image only)
6. Preview uploaded images before submitting
7. Submit registration

### For Admin

- Vendor documents are saved with the vendor user account in the database
- Tax card and logo paths stored in User document
- Documents can be accessed via: `http://localhost:<port>/uploads/vendor-documents/<filename>`
- Can view vendor's tax card and logo through user profile/details page (requires implementation)

## File Storage Structure

```
backend/
  uploads/
    vendor-documents/
      taxCard-1732123456789-123456789.pdf
      logo-1732123456789-987654321.jpg
      ...
```

## Validation

### Backend
- File type: Only JPEG, PNG, GIF, and PDF accepted for tax card
- File type: Only JPEG, PNG, GIF accepted for logo  
- File size: Maximum 5MB per file
- Directory creation: Automatically creates uploads directory if it doesn't exist
- Files stored with unique names to prevent conflicts

### Frontend
- Tax card: Required field, accepts `image/*,.pdf`
- Logo: Required field, accepts `image/*` only
- Real-time preview for image files
- Filename display for non-image files (PDFs)
- Client-side validation before submission

## Security Considerations

1. **File Type Validation**: Server-side validation of MIME types
2. **File Size Limits**: 5MB maximum to prevent abuse
3. **Unique Filenames**: Prevents file name conflicts and overwrites
4. **Separate Storage**: Vendor documents stored in dedicated directory
5. **Path Sanitization**: Multer handles path sanitization automatically
6. **No Overwrite**: Timestamp and random string ensure unique filenames

## API Endpoints

### POST /api/auth/register
**Content-Type**: `multipart/form-data` (for vendors) or `application/json` (for other roles)

**Fields for Vendor Registration**:
- `role`: "vendor" (required)
- `email`: String (required)
- `password`: String (required, min 6 characters)
- `companyName`: String (required)
- `firstName`: String (required)
- `lastName`: String (required)
- `contactPhone`: String (optional)
- `businessDescription`: String (optional)
- `taxCard`: File (required - image or PDF)
- `logo`: File (required - image only)

**Response**:
```json
{
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "role": "vendor",
    "email": "vendor@example.com",
    "companyName": "My Company",
    "firstName": "John",
    "lastName": "Doe",
    "taxCard": "backend/uploads/vendor-documents/taxCard-123.pdf",
    "logo": "backend/uploads/vendor-documents/logo-456.jpg"
  }
}
```

## Testing

1. **Backend**: Start server and check uploads directory creation
2. **Frontend**: Test file selection, preview, and registration submission
3. **Integration**: Verify files are saved and paths stored in database
4. **Access**: Check uploaded files are accessible via static URL
5. **Validation**: Test file type and size restrictions

## Differences from Previous Implementation

**Previous (Incorrect)**: Vendors uploaded tax card and logo when **applying for events** (bazaar/booth)

**Current (Correct)**: Vendors upload tax card and logo during **registration/signup**

**Why the Change**: 
- Company documents are part of vendor identity, not event-specific
- Documents need to be verified before vendor can apply to any events
- Simplifies event application process (no need to upload documents repeatedly)
- Admin can verify vendor legitimacy before approving any applications

## Future Enhancements

- [ ] Add document verification workflow for admin
- [ ] Display vendor documents on admin user management page
- [ ] Add document expiry date tracking for tax cards
- [ ] Allow vendors to update/replace documents from profile page
- [ ] Add document status (pending, verified, rejected)
- [ ] Generate thumbnails for uploaded images
- [ ] Implement virus scanning for uploaded files
- [ ] Add document download endpoint for admin
- [ ] Email notification to admin when new vendor registers with documents
