import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create uploads directories if they don't exist
const vendorDocsDir = path.join(__dirname, '../../uploads/vendor-documents');
const attendeeIdsDir = path.join(__dirname, '../../uploads/attendee-ids');

if (!fs.existsSync(vendorDocsDir)) {
  fs.mkdirSync(vendorDocsDir, { recursive: true });
}
if (!fs.existsSync(attendeeIdsDir)) {
  fs.mkdirSync(attendeeIdsDir, { recursive: true });
}

// Configure storage for vendor documents
const vendorDocStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, vendorDocsDir);
  },
  filename: function (req, file, cb) {
    // Create unique filename: fieldname-timestamp-randomstring.ext
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// Configure storage for attendee IDs
const attendeeIdStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, attendeeIdsDir);
  },
  filename: function (req, file, cb) {
    // Create unique filename: timestamp-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const basename = path.basename(file.originalname, ext);
    cb(null, basename + '-' + uniqueSuffix + ext);
  }
});

// File filter to accept only specific file types
const fileFilter = (req, file, cb) => {
  // Accept images and PDFs
  const allowedMimes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'application/pdf'
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and PDF files are allowed.'), false);
  }
};

// Create multer upload instances
const vendorUpload = multer({
  storage: vendorDocStorage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB max file size
  }
});

const attendeeUpload = multer({
  storage: attendeeIdStorage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max file size
  }
});

// Export generic upload for backward compatibility
export const upload = attendeeUpload;

// Middleware to handle vendor document uploads (tax card and logo)
const uploadHandler = vendorUpload.fields([
  { name: 'taxCard', maxCount: 1 },
  { name: 'logo', maxCount: 1 }
]);

export const vendorDocumentUpload = (req, res, next) => {
  uploadHandler(req, res, (err) => {
    if (err) {
      // Handle multer errors
      return res.status(400).json({ message: err.message });
    }
    // Continue to next middleware
    next();
  });
};

// Middleware to handle multiple file uploads for attendees
export const uploadAttendeeIDs = attendeeUpload.array('attendeeIDs', 5); // Max 5 files (one per attendee)
