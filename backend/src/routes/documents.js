import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { authenticateToken, requireAdminOrEventsOffice } from '../middleware/auth.js';

const router = express.Router();

// Resolve backend and repo roots
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

// Return candidate upload directories
function getCandidateDirs() {
	const envVal = process.env.UPLOADS_DIR || '';
	const envDirs = envVal
		.split(/[;,]/)
		.map((s) => s.trim())
		.filter(Boolean)
		.map((p) => path.resolve(p));

	const repoUploads = path.resolve(backendRoot, '..', 'uploads');
	const backendUploads = path.resolve(backendRoot, 'uploads');

	// Ensure uniqueness
	return Array.from(new Set([...envDirs, repoUploads, backendUploads]));
}

// Ensure candidate directories exist (best-effort)
function ensureDirs() {
	for (const dir of getCandidateDirs()) {
		try {
			if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
		} catch {
			// ignore
		}
	}
}

// Recursively scan directory for files
async function scanDirectory(dir, baseDir = dir) {
	const results = [];
	if (!fs.existsSync(dir)) return results;
	
	const entries = await fs.promises.readdir(dir, { withFileTypes: true });
	for (const entry of entries) {
		const fullPath = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			// Recursively scan subdirectories
			const subFiles = await scanDirectory(fullPath, baseDir);
			results.push(...subFiles);
		} else if (entry.isFile()) {
			try {
				const stat = await fs.promises.stat(fullPath);
				// Store relative path from base directory
				const relativePath = path.relative(baseDir, fullPath);
				results.push({ 
					name: relativePath.replace(/\\/g, '/'), // normalize path separators
					size: stat.size, 
					modifiedAt: stat.mtime,
					fullPath: fullPath
				});
			} catch {
				// skip unreadable
			}
		}
	}
	return results;
}

// List files
router.get('/', authenticateToken, requireAdminOrEventsOffice, async (req, res) => {
	try {
		ensureDirs();
		const dirs = getCandidateDirs();
		const seen = new Set();
		const files = [];
		
		for (const dir of dirs) {
			const foundFiles = await scanDirectory(dir);
			for (const file of foundFiles) {
				// Use filename without directory path for deduplication
				const fileName = path.basename(file.name);
				if (seen.has(fileName)) continue; // first occurrence wins
				files.push({ 
					name: file.name, 
					size: file.size, 
					modifiedAt: file.modifiedAt 
				});
				seen.add(fileName);
			}
		}
		
		res.json({ files });
	} catch (err) {
		console.error('[documents] list error', err);
		res.status(500).json({ message: 'Failed to list documents' });
	}
});

// Download or view one file
router.get('/:name(*)', authenticateToken, requireAdminOrEventsOffice, async (req, res) => {
	try {
		ensureDirs();
		// Support paths with subdirectories (e.g., "attendee-ids/file.pdf")
		const requestedPath = req.params.name || '';
		
		// Normalize path and prevent directory traversal
		const normalizedPath = path.normalize(requestedPath).replace(/^(\.\.(\/|\\|$))+/, '');
		const safeName = path.basename(normalizedPath);
		
		const dirs = getCandidateDirs();
		let full = '';
		
		for (const dir of dirs) {
			const p = path.join(dir, normalizedPath);
			// Security check: ensure the resolved path is within the allowed directory
			if (p.startsWith(dir + path.sep) && fs.existsSync(p)) { 
				full = p; 
				break; 
			}
		}
		
		if (!full) return res.status(404).json({ message: 'File not found' });

		const inline = String(req.query.inline || '').toLowerCase() === '1';
		res.setHeader('X-Content-Type-Options', 'nosniff');
		if (inline) {
			// Hint content type from file extension so browsers can render (e.g., PDFs)
			res.type(full);
			res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
			fs.createReadStream(full).pipe(res);
		} else {
			res.download(full, safeName);
		}
	} catch (err) {
		console.error('[documents] get error', err);
		res.status(500).json({ message: 'Failed to fetch document' });
	}
});

export default router;

