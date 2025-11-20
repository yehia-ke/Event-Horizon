// Get user by ID
export async function getUserById(req, res, next) {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    next(err);
  }
}
import Joi from 'joi';
import bcrypt from 'bcryptjs';
import { User, Admin, EventsOffice } from '../models/User.js';

// Joi schema for query validation (currently no query params; ready for extension)
const getUsersSchema = Joi.object({});

// Joi schema for creating admin/events_office users
const createUserSchema = Joi.object({
  role: Joi.string().valid('admin', 'events_office').required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  adminName: Joi.string().when('role', { is: 'admin', then: Joi.required() }),
  eventName: Joi.string().when('role', { is: 'events_office', then: Joi.required() })
});

export async function getAllUsers(req, res, next) {
  try {
    // Validate query params (none currently, but extensible)
    const { value, error } = getUsersSchema.validate(req.query);
    if (error) return res.status(400).json({ message: error.message });

    // Get all users with detailed information
    const users = await User.find().populate('registeredEvents').lean();
    
    // Add computed fields for easier frontend handling
    const usersWithDetails = users.map(user => ({
      ...user,
      // Ensure status field exists for roles that should have it (admin cannot be blocked)
      status: ['student', 'staff', 'professor', 'ta', 'vendor', 'events_office'].includes(user.role) 
        ? (user.status || 'active') 
        : user.status,
      fullName: user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : null,
      displayName: user.adminName || user.eventName || user.companyName || (user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : null)
    }));
    
    res.json({ users: usersWithDetails });
  } catch (err) {
    next(err);
  }
}

export async function createAdminUser(req, res, next) {
  try {
    const { value, error } = createUserSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const { role, email, password, adminName, eventName } = value;

    // Email domain validation
    const emailLower = email.toLowerCase();
    if (role === 'admin' || role === 'events_office') {
      if (!emailLower.endsWith('@guc.edu.eg')) {
        return res.status(400).json({ message: 'Admin and Events Office accounts must use @guc.edu.eg email' });
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    let newUser;
    if (role === 'admin') {
      newUser = new Admin({
        email,
        passwordHash,
        emailVerified: true, // Admin created accounts are automatically verified
        adminName
      });
    } else if (role === 'events_office') {
      newUser = new EventsOffice({
        email,
        passwordHash,
        emailVerified: true, // Admin created accounts are automatically verified
        eventName
      });
    }

    await newUser.save();

    // Return user without password
    const userResponse = newUser.toObject();
    delete userResponse.passwordHash;

    res.status(201).json({ 
      message: `${role} account created successfully`,
      user: userResponse 
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req, res, next) {
  try {
    const { userId } = req.params;

    // Prevent deleting yourself
    if (userId === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Only allow deleting admin and events_office users
    if (!['admin', 'events_office'].includes(user.role)) {
      return res.status(400).json({ message: 'Can only delete admin and events office accounts' });
    }

    await User.findByIdAndDelete(userId);

    res.json({ 
      message: `${user.role} account deleted successfully`,
      deletedUser: {
        _id: user._id,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
}

// New function to toggle user status
export async function toggleUserStatus(req, res, next) {
  try {
    const { userId } = req.params;

    // Prevent changing your own status
    if (userId === req.user.id) {
      return res.status(400).json({ message: 'Cannot change your own account status' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Only allow changing status for users that have a status field (admin cannot be blocked)
    if (!['student', 'staff', 'professor', 'ta', 'vendor', 'events_office'].includes(user.role)) {
      return res.status(400).json({ message: 'Cannot change status for this user type' });
    }

    // Toggle status - default to 'active' if no status is set
    const currentStatus = user.status || 'active';
    const newStatus = currentStatus === 'active' ? 'blocked' : 'active';
    
    // Update the user directly and save
    user.status = newStatus;
    const updatedUser = await user.save();
    
    // Convert to plain object and remove password
    const userObject = updatedUser.toObject();
    delete userObject.passwordHash;

    res.json({ 
      message: `User status changed to ${newStatus}`,
      user: userObject
    });
  } catch (err) {
    next(err);
  }
}

// Get all professors for workshop selection
export async function getAllProfessors(req, res, next) {
  try {
    const professors = await User.find({ role: 'professor' })
      .select('_id firstName lastName email')
      .lean();
    
    const professorsWithFullName = professors.map(prof => ({
      ...prof,
      fullName: `${prof.firstName} ${prof.lastName}`
    }));
    
    res.json({ professors: professorsWithFullName });
  } catch (err) {
    next(err);
  }
}

// Get all workshops for a professor (created + participating)
export async function getProfessorWorkshops(req, res, next) {
  try {
    const { professorId } = req.params;
    
    const professor = await User.findById(professorId)
      .populate('participatingWorkshops')
      .lean();
    
    if (!professor || professor.role !== 'professor') {
      return res.status(404).json({ message: 'Professor not found' });
    }
    
    // Get workshops created by the professor
    const { Event } = await import('../models/Event.js');
    const createdWorkshops = await Event.find({ 
      eventType: 'workshop', 
      ownerId: professorId 
    }).lean();
    
    // Combine created and participating workshops, remove duplicates
    const allWorkshops = [...createdWorkshops];
    const createdIds = new Set(createdWorkshops.map(w => w._id.toString()));
    
    if (professor.participatingWorkshops) {
      professor.participatingWorkshops.forEach(workshop => {
        if (!createdIds.has(workshop._id.toString())) {
          allWorkshops.push(workshop);
        }
      });
    }
    
    res.json({ workshops: allWorkshops });
  } catch (err) {
    next(err);
  }
}