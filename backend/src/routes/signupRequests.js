import { Router } from 'express';
import { createRequest, listRequests, approveRequest, rejectRequest } from '../controllers/signupRequestController.js';
import { requireAuth } from '../middleware/auth.js';
import { isAdmin } from '../middleware/isAdmin.js';

const router = Router();

// public: create a signup request (used for staff/ta/professor signups)
router.post('/', createRequest);

// admin endpoints
router.get('/', requireAuth, isAdmin, listRequests);
router.post('/:id/approve', requireAuth, isAdmin, approveRequest);
router.post('/:id/reject', requireAuth, isAdmin, rejectRequest);

export default router;
