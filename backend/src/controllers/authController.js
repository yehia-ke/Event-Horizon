import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Joi from 'joi';
import { User } from '../models/User.js';

const registerSchema = Joi.object({
  role: Joi.string().valid('student','staff','professor','ta','admin','events_office','vendor').required(),
  firstName: Joi.string().min(1).max(60).optional(),
  lastName: Joi.string().min(1).max(60).optional(),
  gucId: Joi.string().min(1).max(60).optional(),
  adminName: Joi.string().min(1).max(120).optional(),
  eventName: Joi.string().min(1).max(120).optional(),
  companyName: Joi.string().min(1).max(120).optional(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required()
});

export async function register(req, res, next) {
  try {
    const { value, error } = registerSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const existing = await User.findOne({ email: value.email });
    if (existing) return res.status(409).json({ message: 'Email already used' });

    const passwordHash = await bcrypt.hash(value.password, 10);

    // Build create payload depending on role so discriminators get the right fields
    const createData = {
      role: value.role,
      email: value.email,
      passwordHash,
    };

    // Attach role-specific fields
    if (value.firstName) createData.firstName = value.firstName;
    if (value.lastName) createData.lastName = value.lastName;
    if (value.gucId) createData.gucId = value.gucId;
    if (value.adminName) createData.adminName = value.adminName;
    if (value.eventName) createData.eventName = value.eventName;
    if (value.companyName) createData.companyName = value.companyName;

    const user = await User.create(createData);
    const token = signToken(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) { next(err); }
}

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

// TODO: implement login function
export async function login(req, res, next) {
  try {
    const { value, error } = loginSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const user = await User.findOne({ email: value.email });
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    const passwordValid = await bcrypt.compare(value.password, user.passwordHash);
    if (!passwordValid) return res.status(401).json({ message: 'Invalid email or password' });

    const token = signToken(user);
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  const user = await User.findById(req.user.id).lean();
  res.json({ user: user && publicUser(user) });
}

function signToken(user) {
  const payload = { id: user._id.toString(), role: user.role };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

function publicUser(u) {
  const base = { id: u._id?.toString() || u.id, email: u.email, role: u.role };
  // include role-specific fields
  if (u.firstName) base.firstName = u.firstName;
  if (u.lastName) base.lastName = u.lastName;
  if (u.gucId) base.gucId = u.gucId;
  if (u.adminName) base.adminName = u.adminName;
  if (u.eventName) base.eventName = u.eventName;
  if (u.companyName) base.companyName = u.companyName;
  return base;
}
