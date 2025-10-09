import Joi from 'joi';
import { Court } from '../models/Court.js';

const getCourtsSchema = Joi.object({});

export async function getAllCourts(req, res, next) {
  try {
    const { value, error } = getCourtsSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    const courts = await Court.find().lean();
    res.json({ courts });
  } catch (err) {
    next(err);
  }
}