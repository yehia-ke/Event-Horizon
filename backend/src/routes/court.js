import express from 'express';
import { getAllCourts, getAvailableCourts } from '../controllers/CourtController.js';
import { reserveCourt, listReservations } from '../controllers/CourtReservationController.js';
import { authenticateToken } from '../middleware/auth.js';
const router = express.Router();

router.get('/', getAllCourts);
router.get('/available', getAvailableCourts);
router.post('/reserve', authenticateToken, reserveCourt);
router.get('/reservations', authenticateToken, listReservations);
router.delete('/reserve', authenticateToken, (req,res,next) => {
	// forward to cancelReservation handler in controller
	import('../controllers/CourtReservationController.js').then(module => module.cancelReservation(req,res,next)).catch(next);
});
export default router;