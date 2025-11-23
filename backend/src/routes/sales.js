import express from 'express';
import { getSalesReport } from '../controllers/salesController.js';
import { authenticateToken, requireAdminOrEventsOffice } from '../middleware/auth.js';

const router = express.Router();

// Get sales report (Admin/Events Office only)
// Supports query parameters: eventType, startDate, endDate, sortBy
router.get('/report', authenticateToken, requireAdminOrEventsOffice, getSalesReport);

export default router;
