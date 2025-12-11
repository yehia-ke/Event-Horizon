// src/middleware/auth.js
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

/**
 * Verify JWT and attach user info from DB
 */
export async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [, token] = authHeader.split(' '); // "Bearer <token>"
  if (!token) return res.status(401).json({ message: 'Missing token' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    
    // Fetch current user from DB
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: 'User not found' });

    // Attach user info to req
    req.user = {
      id: user._id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
    };

    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/**
 * Optional authentication - attach user if token is present, but don't fail if missing
 */
export async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [, token] = authHeader.split(' '); // "Bearer <token>"
  
  console.log('[optionalAuth] Auth header:', authHeader ? 'present' : 'missing');
  console.log('[optionalAuth] Token:', token ? 'present' : 'missing');
  
  if (!token) {
    // No token provided, continue without user
    req.user = null;
    return next();
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    console.log('[optionalAuth] Token payload:', payload);
    
    // Fetch current user from DB
    const user = await User.findById(payload.id);
    if (!user) {
      console.log('[optionalAuth] User not found in DB for id:', payload.id);
      req.user = null;
      return next();
    }

    console.log('[optionalAuth] User authenticated:', { id: user._id.toString(), role: user.role, email: user.email });

    // Attach user info to req
    req.user = {
      id: user._id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
    };

    next();
  } catch (err) {
    // Invalid token, continue without user
    console.log('[optionalAuth] Token verification failed:', err.message);
    req.user = null;
    next();
  }
}

/**
 * Ensure the user is an admin
 */
export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
}

export function requireEventsOffice(req, res, next) {
  if (req.user.role !== 'events_office') {
    return res.status(403).json({ message: 'Events Office access required' });
  }
  next();
}

export function requireAdminOrEventsOffice(req, res, next) {
  if (req.user.role !== 'admin' && req.user.role !== 'events_office') {
    return res.status(403).json({ message: 'Admin or Events Office access required' });
  }
  next();
}

export function requireProfessorOrEventsOffice(req, res, next) {
  if (req.user.role !== 'professor' && req.user.role !== 'events_office' && req.user.role !== 'awg') {
    return res.status(403).json({ message: 'Professor, Events Office, or AWG access required' });
  }
  next();
}

/**
 * Ensure the user has a specific role
 */
export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: `${role} access required` });
    }
    next();
  };
}

/**
 * Legacy JWT-only verification (optional)
 * Use this if you only need JWT verification without fetching from DB
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [, token] = authHeader.split(' ');
  if (!token) return res.status(401).json({ message: 'Missing token' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // only token payload
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}
