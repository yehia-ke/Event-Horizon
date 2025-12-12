import Joi from 'joi';
import bcrypt from 'bcryptjs';
import { AWGRequest } from '../models/AWGRequest.js';
import { User, AWG } from '../models/User.js';
import { createNotification } from './notificationController.js';

// Validation schemas
const createAWGRequestSchema = Joi.object({
  awgName: Joi.string().min(1).max(120).required(),
  visionMission: Joi.string().max(1000).optional().allow(''),
  awgEmail: Joi.string().email().required(),
  password: Joi.string().min(6).required()
});

const updateAWGRequestStatusSchema = Joi.object({
  status: Joi.string().valid('accepted', 'rejected').required(),
  rejectionReason: Joi.string().max(500).optional().allow('')
});

// Professor creates AWG registration request
export async function createAWGRequest(req, res) {
  try {
    const { value, error } = createAWGRequestSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // Ensure the requester is a professor
    if (req.user.role !== 'professor') {
      return res.status(403).json({ message: 'Only professors can create AWG registration requests' });
    }

    const { awgName, visionMission, awgEmail, password } = value;

    // Check if email is already in use
    const existingUser = await User.findOne({ email: awgEmail });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    // Check if there's already a pending request with this email
    const existingRequest = await AWGRequest.findOne({ 
      awgEmail: awgEmail,
      status: 'pending' 
    });
    if (existingRequest) {
      return res.status(409).json({ message: 'A pending request with this email already exists' });
    }

    // Check if professor already has an accepted AWG (one professor can only advise one AWG)
    const existingAcceptedAWG = await AWGRequest.findOne({
      academicAdvisor: req.user.id,
      status: 'accepted'
    });
    if (existingAcceptedAWG) {
      return res.status(409).json({ message: 'You can only be the academic advisor of one AWG. You already have an accepted AWG registration.' });
    }

    // Hash the password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create the AWG request
    const awgRequest = await AWGRequest.create({
      academicAdvisor: req.user.id,
      awgName,
      visionMission: visionMission || '',
      awgEmail,
      passwordHash,
      status: 'pending'
    });

    // Notify all Events Office users about the new request
    try {
      const eventsOfficeUsers = await User.find({ role: 'events_office' });
      
      await Promise.all(
        eventsOfficeUsers.map(user =>
          createNotification(
            user._id,
            'awg_request_pending',
            'New AWG Registration Request',
            `A professor has submitted a registration request for AWG "${awgName}"`,
            awgRequest._id,
            'AWGRequest'
          )
        )
      );
    } catch (notificationError) {
      // Log notification error but don't fail the request
      console.error('Error creating notifications for Events Office:', notificationError);
    }

    res.status(201).json({ 
      message: 'AWG registration request submitted successfully',
      request: awgRequest 
    });
  } catch (error) {
    console.error('Error creating AWG request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get all AWG requests (for Events Office)
export async function getAllAWGRequests(req, res) {
  try {
    const { status } = req.query;
    
    const filter = {};
    if (status) {
      filter.status = status;
    }

    const requests = await AWGRequest.find(filter)
      .populate('academicAdvisor', 'firstName lastName email gucId')
      .sort({ createdAt: -1 });

    res.status(200).json({ requests });
  } catch (error) {
    console.error('Error fetching AWG requests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get AWG requests for a specific professor
export async function getMyAWGRequests(req, res) {
  try {
    const requests = await AWGRequest.find({ academicAdvisor: req.user.id })
      .sort({ createdAt: -1 });

    res.status(200).json({ requests });
  } catch (error) {
    console.error('Error fetching professor AWG requests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Get a single AWG request by ID
export async function getAWGRequestById(req, res) {
  try {
    const { id } = req.params;

    const request = await AWGRequest.findById(id)
      .populate('academicAdvisor', 'firstName lastName email gucId');

    if (!request) {
      return res.status(404).json({ message: 'AWG request not found' });
    }

    res.status(200).json({ request });
  } catch (error) {
    console.error('Error fetching AWG request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Update AWG request status (accept/reject) - Events Office only
export async function updateAWGRequestStatus(req, res) {
  try {
    const { id } = req.params;
    const { value, error } = updateAWGRequestStatusSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const { status, rejectionReason } = value;

    const request = await AWGRequest.findById(id)
      .populate('academicAdvisor', 'firstName lastName email');

    if (!request) {
      return res.status(404).json({ message: 'AWG request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request has already been processed' });
    }

    if (status === 'accepted') {
      // Check again if email is already in use (race condition safety)
      const existingUser = await User.findOne({ email: request.awgEmail });
      if (existingUser) {
        return res.status(409).json({ message: 'Email is already in use' });
      }

      // Create the AWG user
      const awgUser = await AWG.create({
        role: 'awg',
        email: request.awgEmail,
        emailVerified: true, // AWG accounts are pre-verified
        passwordHash: request.passwordHash,
        awgName: request.awgName,
        visionMission: request.visionMission,
        academicAdvisor: request.academicAdvisor,
        status: 'active'
      });

      // Update request status
      request.status = 'accepted';
      await request.save();

      // Notify the academic advisor (professor)
      try {
        await createNotification(
          request.academicAdvisor._id,
          'awg_request_accepted',
          'AWG Registration Approved',
          `Your AWG registration request for "${request.awgName}" has been approved. The AWG can now log in.`,
          awgUser._id,
          'User'
        );
      } catch (notificationError) {
        console.error('Error creating notification for professor:', notificationError);
      }

      res.status(200).json({ 
        message: 'AWG request accepted and user created successfully',
        request,
        awgUser: {
          _id: awgUser._id,
          email: awgUser.email,
          awgName: awgUser.awgName
        }
      });
    } else if (status === 'rejected') {
      // Update request status
      request.status = 'rejected';
      request.rejectionReason = rejectionReason || '';
      await request.save();

      // Notify the academic advisor (professor)
      try {
        await createNotification(
          request.academicAdvisor._id,
          'awg_request_rejected',
          'AWG Registration Rejected',
          `Your AWG registration request for "${request.awgName}" has been rejected. ${rejectionReason ? `Reason: ${rejectionReason}` : ''}`,
          request._id,
          'AWGRequest'
        );
      } catch (notificationError) {
        console.error('Error creating notification for professor:', notificationError);
      }

      res.status(200).json({ 
        message: 'AWG request rejected',
        request
      });
    }
  } catch (error) {
    console.error('Error updating AWG request status:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}

// Delete an AWG request (only if pending and by the professor who created it)
export async function deleteAWGRequest(req, res) {
  try {
    const { id } = req.params;

    const request = await AWGRequest.findById(id);

    if (!request) {
      return res.status(404).json({ message: 'AWG request not found' });
    }

    // Only the professor who created the request can delete it
    if (req.user.role === 'professor' && request.academicAdvisor.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: 'You can only delete your own AWG requests' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Only pending requests can be deleted' });
    }

    await AWGRequest.findByIdAndDelete(id);

    res.status(200).json({ message: 'AWG request deleted successfully' });
  } catch (error) {
    console.error('Error deleting AWG request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
}
