import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Joi from 'joi';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { SignupRequest } from '../models/SignupRequest.js';
import { sendVerificationEmail } from '../utils/mailer.js';
import { saveBase64File } from '../utils/base64Upload.js';
import { createVendorNotification } from './notificationController.js';

const registerSchema = Joi.object({
  role: Joi.string().valid('student','staff','professor','ta','admin','events_office','vendor').required(),
  firstName: Joi.string().min(1).max(60).optional(),
  lastName: Joi.string().min(1).max(60).optional(),
  gucId: Joi.string().min(1).max(60).optional(),
  adminName: Joi.string().min(1).max(120).optional(),
  eventName: Joi.string().min(1).max(120).optional(),
  companyName: Joi.string().min(1).max(120).optional(),
  contactPhone: Joi.string().min(1).max(20).optional(),
  businessDescription: Joi.string().min(1).max(500).optional(),
  taxCard: Joi.string().optional(), // base64 encoded
  logo: Joi.string().optional(), // base64 encoded
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required()
});

export async function register(req, res, next) {
  try {
    const { value, error } = registerSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // Server-side enforcement: specific email domain rules per role
    const emailLower = String(value.email).toLowerCase();
    
    if (value.role === 'student') {
      if (!emailLower.endsWith('@student.guc.edu.eg')) {
        return res.status(400).json({ message: 'Student accounts must use @student.guc.edu.eg email' });
      }
    } else if (['staff', 'professor', 'ta'].includes(value.role)) {
      if (!emailLower.endsWith('@guc.edu.eg')) {
        return res.status(400).json({ message: 'Staff, Professor, and TA accounts must use @guc.edu.eg email' });
      }
    }

    const existing = await User.findOne({ email: value.email });
    if (existing) return res.status(409).json({ message: 'Email already used' });

    // Check for duplicate GUC ID for roles that use it
    if (['student', 'staff', 'professor', 'ta'].includes(value.role) && value.gucId) {
      const existingGucId = await User.findOne({ 
        role: { $in: ['student', 'staff', 'professor', 'ta'] },
        gucId: value.gucId 
      });
      if (existingGucId) return res.status(409).json({ message: 'GUC ID already used' });
    }

    // Hash password early so we can store it on pending requests if needed
    const passwordHash = await bcrypt.hash(value.password, 10);

    // If role requires admin approval, create a SignupRequest instead
    const needsApprovalRoles = ['staff', 'professor', 'ta'];
    if (needsApprovalRoles.includes(value.role)) {
      // ensure no existing pending request
      const existingReq = await SignupRequest.findOne({ email: value.email, status: 'pending' });
      if (existingReq) return res.status(409).json({ message: 'Signup request already pending' });

      // Check for duplicate GUC ID in pending signup requests
      if (value.gucId) {
        const existingGucIdReq = await SignupRequest.findOne({ 
          status: 'pending',
          'data.gucId': value.gucId 
        });
        if (existingGucIdReq) return res.status(409).json({ message: 'GUC ID already used in a pending request' });
      }

      const request = await SignupRequest.create({
        role: value.role,
        email: value.email,
        passwordHash,
        data: {
          firstName: value.firstName,
          lastName: value.lastName,
          gucId: value.gucId
        }
      });
      return res.status(202).json({ message: 'Signup request submitted and awaiting admin approval', requestId: request._id });
    }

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
    if (value.contactPhone) createData.contactPhone = value.contactPhone;
    if (value.businessDescription) createData.businessDescription = value.businessDescription;
    
    // For vendors, handle base64 file uploads
    if (value.role === 'vendor') {
      try {
        // Handle base64 encoded files
        if (value.taxCard) {
          const taxCardPath = saveBase64File(value.taxCard, 'vendor-documents', 'taxCard');
          createData.taxCard = taxCardPath;
        }
        if (value.logo) {
          const logoPath = saveBase64File(value.logo, 'vendor-documents', 'logo');
          createData.logo = logoPath;
        }
      } catch (fileError) {
        console.error('Error saving vendor files:', fileError);
        return res.status(400).json({ message: 'Failed to process uploaded files' });
      }
    }

    const user = await User.create(createData);
    
    // For vendors, create notifications for admin/events office
    if (value.role === 'vendor') {
      try {
        await createVendorNotification({
          companyName: value.companyName,
          contactPerson: value.firstName && value.lastName 
            ? `${value.firstName} ${value.lastName}`
            : 'Unknown',
          email: value.email,
          contactPhone: value.contactPhone,
          businessDescription: value.businessDescription
        }, 'pending');
        console.log('✅ Vendor notification created for new registration');
      } catch (notificationError) {
        console.error('Failed to create vendor notification:', notificationError);
        // Don't fail the registration if notification fails
      }
    }
    
    // For students, use SignupRequest flow (like staff/professor/TA) for email verification
    if (value.role === 'student') {
      // Delete the user we just created (we'll create it after verification)
      await User.deleteOne({ _id: user._id });
      
      // Create a SignupRequest with status 'approved' (students don't need admin approval)
      const signupRequest = await SignupRequest.create({
        role: value.role,
        email: value.email,
        passwordHash,
        data: {
          firstName: value.firstName,
          lastName: value.lastName,
          gucId: value.gucId
        },
        status: 'approved' // Auto-approved for students
      });
      
      // Generate verification token that references the signup request
      const verificationToken = jwt.sign(
        { signupRequestId: signupRequest._id.toString(), t: 'approve' },
        process.env.JWT_SECRET || 'dev',
        { expiresIn: '24h' }
      );
      
      // Create verification link
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const verificationLink = `${frontendUrl}/verify-email?token=${verificationToken}`;
      
      // Store verification info on the request
      signupRequest.verificationToken = verificationToken;
      signupRequest.verificationLink = verificationLink;
      signupRequest.verificationSentAt = new Date();
      await signupRequest.save();
      
      // Try to send verification email; if it fails, log it but don't crash
      try {
        await sendVerificationEmail(signupRequest.email, verificationLink);
      } catch (err) {
        console.error('Failed to send verification email for student:', err);
        console.log('Verification link for', signupRequest.email, ':', verificationLink);
      }
      
      return res.status(201).json({ 
        message: 'Registration successful! Please check your email to verify your account.',
        requiresVerification: true
      });
    }
    
    // For other roles, return token immediately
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

    // Check if email is verified
    if (!user.emailVerified) {
      return res.status(403).json({ message: 'Please verify your email before logging in.' });
    }

    // Check if user is blocked (only for roles that have status field, admin cannot be blocked)
    if (['student', 'staff', 'professor', 'ta', 'vendor', 'events_office'].includes(user.role)) {
      if (user.status === 'blocked') {
        return res.status(403).json({ message: 'Your account is blocked. Please contact support.' });
      }
    }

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

export async function updateProfile(req, res, next) {
  try {
    const userId = req.user.id;
    const allowedUpdates = ['firstName', 'lastName', 'gucId', 'department'];
    const updates = {};

    // Only allow updating specific fields
    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    // Check for duplicate GUC ID if updating it
    if (updates.gucId) {
      const existingUser = await User.findOne({ 
        gucId: updates.gucId,
        _id: { $ne: userId }
      });
      if (existingUser) {
        return res.status(409).json({ message: 'GUC ID already in use' });
      }
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: publicUser(user), message: 'Profile updated successfully' });
  } catch (err) {
    next(err);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).json({ message: 'No verification token provided' });
    }

    // First, try to verify the token as a JWT (for SignupRequest flow)
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev');
      
      // If it's a JWT with signupRequestId, handle the SignupRequest flow
      if (payload.signupRequestId) {
        const signupRequest = await SignupRequest.findById(payload.signupRequestId);
        
        if (!signupRequest) {
          return res.status(400).json({ message: 'Token is invalid or has expired.' });
        }
        
        // If already completed, return success (link was already used)
        if (signupRequest.status === 'completed') {
          return res.json({ message: 'Email already verified! You can now log in.' });
        }
        
        // If not approved yet, return error
        if (signupRequest.status !== 'approved') {
          return res.status(400).json({ message: 'Signup request is not approved.' });
        }
        
        // Check if user already exists (already verified)
        const existingUser = await User.findOne({ email: signupRequest.email });
        if (existingUser) {
          // User already exists - mark signup request as completed
          signupRequest.status = 'completed';
          signupRequest.verifiedAt = new Date();
          await signupRequest.save();
          return res.json({ message: 'Email already verified! You can now log in.' });
        }
        
        // Create the user from the signup request
        const userData = {
          role: signupRequest.role,
          email: signupRequest.email,
          passwordHash: signupRequest.passwordHash,
          emailVerified: true,
          ...signupRequest.data
        };
        
        const user = await User.create(userData);
        
        // Mark the signup request as completed
        signupRequest.status = 'completed';
        signupRequest.verifiedAt = new Date();
        await signupRequest.save();
        
        return res.json({ message: 'Email verified successfully! You can now log in.' });
      }
    } catch (jwtError) {
      // If JWT verification fails, try the legacy crypto-hashed token approach
      // This handles the old verification flow if it exists
    }

    // Legacy flow: Hash the incoming token and look for it in the User model
    const hashedToken = crypto
      .createHash('sha256')
      .update(String(token))
      .digest('hex');

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationTokenExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Token is invalid or has expired.' });
    }

    // If valid, update user to be verified
    user.emailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationTokenExpires = undefined;
    await user.save();

    res.json({ message: 'Email verified successfully! You can now log in.' });
  } catch (err) {
    next(err);
  }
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
  if (u.studentOrStaffId) base.studentOrStaffId = u.studentOrStaffId;
  if (u.department) base.department = u.department;
  if (u.status) base.status = u.status;
  if (u.adminName) base.adminName = u.adminName;
  if (u.eventName) base.eventName = u.eventName;
  if (u.companyName) base.companyName = u.companyName;
  if (u.wallet !== undefined) base.wallet = u.wallet;
  if (u.createdAt) base.createdAt = u.createdAt;
  return base;
}
