import { Session } from '../models/Session.js';
import { User } from '../models/User.js';

// Get all sessions (for Events Office)
export async function getAllSessions(req, res, next) {
  try {
    const sessions = await Session.find()
      .populate('participants', 'firstName lastName email gucId')
      .sort({ startDate: 1 }); // Sort by date ascending

    res.json(sessions);
  } catch (err) {
    next(err);
  }
}

// Get session by ID
export async function getSessionById(req, res, next) {
  try {
    const { sessionId } = req.params;
    
    const session = await Session.findById(sessionId)
      .populate('participants', 'firstName lastName email gucId');
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    res.json(session);
  } catch (err) {
    next(err);
  }
}

// Create new gym session (Events Office only)
export async function createSession(req, res, next) {
  try {
    const {
      startDate,
      duration,
      sessionType,
      maxParticipants
    } = req.body;

    // Validate required fields
    if (!startDate || !duration || !sessionType || !maxParticipants) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Validate session type
    const validTypes = ['yoga', 'pilates', 'zumba', 'cross_circuit', 'aerobics', 'kickboxing'];
    if (!validTypes.includes(sessionType)) {
      return res.status(400).json({ message: 'Invalid session type' });
    }

    // Validate date is in the future
    const sessionDate = new Date(startDate);
    if (sessionDate <= new Date()) {
      return res.status(400).json({ message: 'Session date must be in the future' });
    }

    // Validate duration
    if (duration <= 0 || duration > 8) {
      return res.status(400).json({ message: 'Duration must be between 1 and 8 hours' });
    }

    // Validate max participants
    if (maxParticipants <= 0 || maxParticipants > 100) {
      return res.status(400).json({ message: 'Max participants must be between 1 and 100' });
    }

    const session = new Session({
      startDate: sessionDate,
      duration,
      sessionType,
      maxParticipants,
      participants: [] // Start with empty participants
    });

    await session.save();

    res.status(201).json({
      message: 'Gym session created successfully',
      session
    });

  } catch (error) {
    console.error('Error creating session:', error);
    next(error);
  }
}

// Update session (Events Office only)
export async function updateSession(req, res, next) {
  try {
    const { sessionId } = req.params;
    const {
      startDate,
      duration,
      sessionType,
      maxParticipants
    } = req.body;

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Validate if provided
    if (startDate) {
      const sessionDate = new Date(startDate);
      if (sessionDate <= new Date()) {
        return res.status(400).json({ message: 'Session date must be in the future' });
      }
      session.startDate = sessionDate;
    }

    if (duration) {
      if (duration <= 0 || duration > 8) {
        return res.status(400).json({ message: 'Duration must be between 1 and 8 hours' });
      }
      session.duration = duration;
    }

    if (sessionType) {
      const validTypes = ['yoga', 'pilates', 'zumba', 'cross_circuit', 'aerobics', 'kickboxing'];
      if (!validTypes.includes(sessionType)) {
        return res.status(400).json({ message: 'Invalid session type' });
      }
      session.sessionType = sessionType;
    }

    if (maxParticipants) {
      if (maxParticipants <= 0 || maxParticipants > 100) {
        return res.status(400).json({ message: 'Max participants must be between 1 and 100' });
      }
      
      // Check if new max is less than current participants
      if (maxParticipants < session.participants.length) {
        return res.status(400).json({ 
          message: `Cannot reduce max participants below current participant count (${session.participants.length})` 
        });
      }
      
      session.maxParticipants = maxParticipants;
    }

    await session.save();

    const updatedSession = await Session.findById(sessionId)
      .populate('participants', 'firstName lastName email gucId');

    res.json({
      message: 'Session updated successfully',
      session: updatedSession
    });

  } catch (error) {
    console.error('Error updating session:', error);
    next(error);
  }
}

// Delete session (Events Office only)
export async function deleteSession(req, res, next) {
  try {
    const { sessionId } = req.params;

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Check if session has participants
    if (session.participants.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete session with registered participants. Please remove all participants first.' 
      });
    }

    await Session.findByIdAndDelete(sessionId);

    res.json({ message: 'Session deleted successfully' });

  } catch (error) {
    console.error('Error deleting session:', error);
    next(error);
  }
}

// Add participant to session (for students)
export async function joinSession(req, res, next) {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Check if session is full
    if (session.participants.length >= session.maxParticipants) {
      return res.status(400).json({ message: 'Session is full' });
    }

    // Check if user is already registered
    if (session.participants.includes(userId)) {
      return res.status(400).json({ message: 'You are already registered for this session' });
    }

    // Check if session is in the future
    if (session.startDate <= new Date()) {
      return res.status(400).json({ message: 'Cannot join past sessions' });
    }

    session.participants.push(userId);
    await session.save();

    const updatedSession = await Session.findById(sessionId)
      .populate('participants', 'firstName lastName email gucId');

    res.json({
      message: 'Successfully joined session',
      session: updatedSession
    });

  } catch (error) {
    console.error('Error joining session:', error);
    next(error);
  }
}

// Remove participant from session (for students and Events Office)
export async function leaveSession(req, res, next) {
  try {
    const { sessionId } = req.params;
    const { userId } = req.body; // For Events Office to remove specific users
    const requestingUserId = req.user.id;

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Determine which user to remove
    const userToRemove = userId || requestingUserId;

    // Check if user is registered
    if (!session.participants.includes(userToRemove)) {
      return res.status(400).json({ message: 'User is not registered for this session' });
    }

    // Remove user from participants
    session.participants = session.participants.filter(
      participant => participant.toString() !== userToRemove.toString()
    );
    
    await session.save();

    const updatedSession = await Session.findById(sessionId)
      .populate('participants', 'firstName lastName email gucId');

    res.json({
      message: 'Successfully removed from session',
      session: updatedSession
    });

  } catch (error) {
    console.error('Error leaving session:', error);
    next(error);
  }
}

// Get sessions for current user (students)
export async function getUserSessions(req, res, next) {
  try {
    const userId = req.user.id;

    const sessions = await Session.find({ participants: userId })
      .populate('participants', 'firstName lastName email gucId')
      .sort({ startDate: 1 });

    res.json(sessions);
  } catch (err) {
    next(err); // Keep error handling intact
  }
}
