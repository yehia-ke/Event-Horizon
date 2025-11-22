import { User } from '../models/User.js';
import { Event } from '../models/Event.js';
import Joi from 'joi';

const eventIdSchema = Joi.object({
  eventId: Joi.string().hex().length(24).required(),
});

/**
 * @description Get the current user's favorite events
 * @route GET /api/favorites
 * @access Private
 */
export async function getFavorites(req, res, next) {
  try {
    const user = await User.findById(req.user.id).populate('favorites').lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ favorites: user.favorites || [] });
  } catch (err) {
    next(err);
  }
}

/**
 * @description Add an event to the current user's favorites
 * @route POST /api/favorites
 * @access Private
 */
export async function addFavorite(req, res, next) {
  try {
    const { error, value } = eventIdSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: `Invalid event ID: ${error.details[0].message}` });
    }

    const { eventId } = value;

    // Check if the event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Add to favorites if it's not already there
    if (!user.favorites.includes(eventId)) {
      user.favorites.push(eventId);
      await user.save();
    }

    res.status(200).json({ message: 'Event added to favorites', favorites: user.favorites });
  } catch (err) {
    next(err);
  }
}

/** * @description Remove an event from the current user's favorites
 * @route DELETE /api/favorites/:eventId
 * @access Private
 */
export async function removeFavorite(req, res, next) {
  try {
    const { error, value } = eventIdSchema.validate(req.params);
     if (error) {
      return res.status(400).json({ message: `Invalid event ID: ${error.details[0].message}` });
    }

    const { eventId } = value;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Remove from favorites
    const initialCount = user.favorites.length;
    user.favorites = user.favorites.filter(favId => favId.toString() !== eventId);

    if (user.favorites.length < initialCount) {
      await user.save();
      res.status(200).json({ message: 'Event removed from favorites', favorites: user.favorites });
    } else {
      // Event was not in favorites list
      res.status(404).json({ message: 'Event not found in favorites' });
    }
  } catch (err) {
    next(err);
  }
}
