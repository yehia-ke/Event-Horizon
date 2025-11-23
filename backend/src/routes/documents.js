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

// List files
router.get('/', authenticateToken, requireAdminOrEventsOffice, async (req, res) => {
	try {
		ensureDirs();
		const dirs = getCandidateDirs();
		const seen = new Set();
		const files = [];
		for (const dir of dirs) {
			if (!fs.existsSync(dir)) continue;
			const entries = await fs.promises.readdir(dir, { withFileTypes: true });
			for (const e of entries) {
				if (!e.isFile()) continue;
				if (seen.has(e.name)) continue; // first occurrence wins
				const full = path.join(dir, e.name);
				try {
					const stat = await fs.promises.stat(full);
					files.push({ name: e.name, size: stat.size, modifiedAt: stat.mtime });
					seen.add(e.name);
				} catch {
					// skip unreadable
				}
			}
		}
		res.json({ files });
	} catch (err) {
		console.error('[documents] list error', err);
		res.status(500).json({ message: 'Failed to list documents' });
	}
});

// Download or view one file
router.get('/:name', authenticateToken, requireAdminOrEventsOffice, async (req, res) => {
	try {
		ensureDirs();
		const safeName = path.basename(req.params.name || '');
		const dirs = getCandidateDirs();
		let full = '';
		for (const dir of dirs) {
			const p = path.join(dir, safeName);
			if (p.startsWith(dir) && fs.existsSync(p)) { full = p; break; }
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

