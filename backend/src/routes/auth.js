import { Router } from 'express';
import { register, login, me, verifyEmail } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { vendorDocumentUpload } from '../middleware/upload.js';

const router = Router();

router.post('/register', vendorDocumentUpload, register);
router.post('/login', login);
router.get('/me', requireAuth, me);
router.get('/verify-email', verifyEmail);

export default router;
