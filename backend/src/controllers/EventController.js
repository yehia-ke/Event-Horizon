import Joi from 'joi';
import { Event as EventModel } from '../models/Event.js';

// Joi schema for optional query parameters
const getEventsSchema = Joi.object({
    eventType: Joi.string(),
    ownerId: Joi.string()
});

// Controller method to get all events
export const getAllEvents = async (req, res) => {
    try {
        const { eventType, ownerId } = req.query;
        
        // Build query conditions
        const query = {};
        
        // Check both type fields for workshop type
        if (eventType === 'workshop') {
            query.$or = [
                { type: 'workshop' },
                { eventType: 'workshop' }
            ];
        }
        
        if (ownerId) {
            query.ownerId = ownerId;
        }

        const events = await EventModel.find(query);
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Controller method to create a workshop event
export const createWorkshopEvent = async (req, res) => {
    try {
        // Map frontend fields to Event/Workshop model fields
        const {
            workshopName,
            location,
            startDate,
            endDate,
            shortDescription,
            fullAgenda,
            facultyResponsible,
            requiredBudget,
            fundingSource,
            extraResources,
            capacity,
            registrationDeadline,
            ownerId // should be provided by frontend or from auth
        } = req.body;

        const workshop = await EventModel.create({
            eventType: 'workshop',
            eventName: workshopName,
            location,
            description: shortDescription,
            startTime: startDate,
            endTime: endDate,
            registrationDeadline,
            ownerId,
            fullAgenda,
            faculty: facultyResponsible,
            budget: requiredBudget,
            fundingSource,
            extraResources,
            capacity,
            type: 'workshop'
        });

        res.status(201).json(workshop);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};

// Controller method to update a workshop event
export const updateWorkshopEvent = async (req, res) => {
    try {
        const { workshopId } = req.params;
        const workshop = await EventModel.findById(workshopId);

        if (!workshop) {
            return res.status(404).json({ message: 'Workshop not found' });
        }

        if (workshop.type !== 'workshop' && workshop.eventType !== 'workshop') {
            return res.status(400).json({ message: 'Event is not a workshop' });
        }

        const updatedWorkshop = await EventModel.findByIdAndUpdate(
            workshopId, 
            { ...req.body },
            { new: true, runValidators: true }
        );

        res.json(updatedWorkshop);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
};
