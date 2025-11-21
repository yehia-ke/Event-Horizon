import express from 'express';
import { getFavorites, addFavorite, removeFavorite } from '../controllers/favoriteController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// All favorite routes require a logged-in user
router.use(requireAuth);

router.get('/', getFavorites);
router.post('/', addFavorite);
router.delete('/:eventId', removeFavorite);

export default router;
