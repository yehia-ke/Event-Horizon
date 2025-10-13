import express from 'express';
import {
  viewUpcomingBazaars,
  applyToBazaar,
  applyForBooth,
  viewMyApplications,
  viewAcceptedApplications
} from '../controllers/vendorController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/bazaars', authenticateToken, viewUpcomingBazaars);
router.post('/apply-bazaar', authenticateToken, applyToBazaar);
router.post('/apply-booth', authenticateToken, applyForBooth);
router.get('/applications', authenticateToken, viewMyApplications);
router.get('/accepted', authenticateToken, viewAcceptedApplications);

export default router;
