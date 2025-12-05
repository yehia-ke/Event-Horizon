import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Save a base64 encoded file to disk
 * @param {string} base64Data - The base64 encoded data (with or without data URI prefix)
 * @param {string} directory - Directory to save the file (relative to uploads folder)
 * @param {string} originalName - Original filename (optional, for extension)
 * @returns {string} - Path to the saved file
 */
export function saveBase64File(base64Data, directory, originalName = 'file') {
  // Remove data URI prefix if present (e.g., "data:image/jpeg;base64,")
  const base64Match = base64Data.match(/^data:([^;]+);base64,(.+)$/);
  let base64String;
  let mimeType;
  
  if (base64Match) {
    mimeType = base64Match[1];
    base64String = base64Match[2];
  } else {
    base64String = base64Data;
    mimeType = 'application/octet-stream';
  }

  // Determine file extension from mime type
  const mimeToExt = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/gif': '.gif',
    'application/pdf': '.pdf',
  };
  
  const ext = mimeToExt[mimeType] || path.extname(originalName) || '.bin';
  
  // Create unique filename
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
  const filename = `upload-${uniqueSuffix}${ext}`;
  
  // Ensure directory exists
  const uploadsDir = path.join(__dirname, '../../uploads', directory);
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  
  // Save file
  const filepath = path.join(uploadsDir, filename);
  const buffer = Buffer.from(base64String, 'base64');
  fs.writeFileSync(filepath, buffer);
  
  // Return relative path from uploads folder
  return path.join('uploads', directory, filename).replace(/\\/g, '/');
}
