# Vendor Document Upload Feature

## Overview
Vendors can now upload a tax card and company logo to prove company validity when applying for bazaar events or platform booths.

## Backend Changes

### 1. Dependencies
- **Installed**: `multer` package for handling multipart/form-data file uploads

### 2. Model Updates
**File**: `backend/src/models/VendorApplicationRequest.js`
- Added `taxCard` field (String) to store file path of uploaded tax card
- Added `logo` field (String) to store file path of uploaded company logo

### 3. Middleware
**File**: `backend/src/middleware/upload.js` (NEW)
- Created multer storage configuration for vendor documents
- Files are stored in `backend/uploads/vendor-documents/`
- Accepts: JPEG, PNG, GIF, PDF files
- Maximum file size: 5MB per file
- Unique filenames with timestamp and random string
- Exports `vendorDocumentUpload` middleware for handling both tax card and logo

### 4. Controller Updates

**File**: `backend/src/controllers/VendorApplicationController.js`
- Updated `createVendorRequest` to:
  - Handle file uploads from `req.files`
  - Parse JSON-stringified attendees from FormData
  - Store file paths in database

**File**: `backend/src/controllers/vendorController.js`
- Updated `applyToBazaar` to:
  - Handle file uploads from `req.files`
  - Parse JSON-stringified attendees from FormData
  - Store file paths in database for both bazaar and booth applications

### 5. Route Updates

**File**: `backend/src/routes/vendorApplications.js`
- Added `vendorDocumentUpload` middleware to POST `/` route

**File**: `backend/src/routes/vendorRoutes.js`
- Added `vendorDocumentUpload` middleware to POST `/apply` route

### 6. Static File Serving

**File**: `backend/src/app.js`
- Added static file serving for `/uploads` directory
- Uploaded documents are accessible at `http://localhost:<port>/uploads/vendor-documents/<filename>`

## Frontend Changes

### 1. Bazaar Application Form
**File**: `frontend/src/pages/Vendorapply/VendorApply.tsx`

**State Management**:
- Added `taxCard` state (File | null)
- Added `logo` state (File | null)
- Added `taxCardPreview` state (string) for image preview
- Added `logoPreview` state (string) for image preview

**File Handlers**:
- `handleTaxCardChange`: Handles tax card file selection and preview
- `handleLogoChange`: Handles logo file selection and preview

**Form Updates**:
- Added tax card upload input (accepts images and PDFs)
- Added logo upload input (accepts images only)
- Shows image preview when available
- Shows filename when file is selected but not an image
- Both fields marked as required
- Updated form submission to use FormData instead of JSON

### 2. Booth Application Form
**File**: `frontend/src/pages/Vendorapply/VendorBoothApply.tsx`

**Same updates as Bazaar form**:
- Added file upload states and handlers
- Added file upload inputs to the form
- Updated form submission to use FormData
- Updated instructional text to mention document requirements

## Usage

### For Vendors

1. Navigate to bazaar or booth application form
2. Fill in required fields (attendees, booth size, etc.)
3. **Upload Tax Card**: Click "Choose File" and select tax card (image or PDF)
4. **Upload Logo**: Click "Choose File" and select company logo (image only)
5. Preview uploaded images before submitting
6. Submit application

### For Admin/Events Office

- Uploaded documents are saved in the database with vendor applications
- File paths are stored as: `backend/uploads/vendor-documents/<filename>`
- Documents can be accessed via: `http://localhost:<port>/uploads/vendor-documents/<filename>`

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

### Frontend
- Tax card: Required field, accepts `image/*,.pdf`
- Logo: Required field, accepts `image/*` only
- Real-time preview for image files
- Filename display for non-image files (PDFs)

## Security Considerations

1. **File Type Validation**: Server-side validation of MIME types
2. **File Size Limits**: 5MB maximum to prevent abuse
3. **Unique Filenames**: Prevents file name conflicts and overwrites
4. **Separate Storage**: Vendor documents stored in dedicated directory
5. **Path Sanitization**: Multer handles path sanitization automatically

## API Endpoints

### POST /api/vendors/apply
**Content-Type**: `multipart/form-data`

**Fields**:
- `eventId`: String (required for bazaar)
- `eventType`: String (required: 'bazaar' or 'booth')
- `boothSize`: String (required)
- `attendees`: JSON string (required)
- `specialRequirements`: String (optional)
- `requestMessage`: String (optional)
- `durationWeeks`: Number (required for booth)
- `location`: String (required for booth)
- `taxCard`: File (optional but recommended)
- `logo`: File (optional but recommended)

### POST /api/vendor-applications/
Same as above (alternative endpoint)

## Testing

1. **Backend**: Start server and check uploads directory creation
2. **Frontend**: Test file selection, preview, and form submission
3. **Integration**: Verify files are saved and paths stored in database
4. **Access**: Check uploaded files are accessible via static URL

## Future Enhancements

- [ ] Add document verification status by admin
- [ ] Allow document updates/replacements
- [ ] Add image compression for logos
- [ ] Generate thumbnails for uploaded documents
- [ ] Add document expiry date tracking for tax cards
- [ ] Implement virus scanning for uploaded files
