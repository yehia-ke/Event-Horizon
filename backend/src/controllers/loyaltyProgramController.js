import { LoyaltyProgram } from '../models/LoyaltyProgram.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';

// Apply to GUC Loyalty Program (Vendor only)
export const applyToLoyaltyProgram = async (req, res) => {
  try {
    const vendorId = req.user.id;
    const {
      discountRate,
      promoCode,
      termsAndConditions,
      brandLogo,
      brandDescription,
      contactEmail,
      contactPhone,
      website,
      category
    } = req.body;

    // Validate required fields
    if (!discountRate || !promoCode || !termsAndConditions || !contactEmail) {
      return res.status(400).json({
        message: 'Discount rate, promo code, terms and conditions, and contact email are required'
      });
    }

    // Validate discount rate
    if (discountRate < 1 || discountRate > 100 || !Number.isInteger(discountRate)) {
      return res.status(400).json({
        message: 'Discount rate must be an integer between 1 and 100'
      });
    }

    // Validate promo code format
    const promoCodeRegex = /^[A-Z0-9]{3,20}$/;
    if (!promoCodeRegex.test(promoCode.toUpperCase())) {
      return res.status(400).json({
        message: 'Promo code must be 3-20 characters long and contain only letters and numbers'
      });
    }

    // Check if vendor already has an active or pending loyalty program
    const existingProgram = await LoyaltyProgram.findOne({
      vendorId,
      status: { $in: ['active', 'pending'] }
    });

    if (existingProgram) {
      return res.status(400).json({
        message: `You already have a ${existingProgram.status} loyalty program. Please cancel it first if you want to create a new one.`
      });
    }

    // Check if promo code is already in use
    const existingPromoCode = await LoyaltyProgram.findOne({
      promoCode: promoCode.toUpperCase(),
      status: { $in: ['active', 'pending'] }
    });

    if (existingPromoCode) {
      return res.status(400).json({
        message: 'This promo code is already in use. Please choose a different one.'
      });
    }

    // Get vendor details
    const vendor = await User.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    // Create loyalty program with pending status
    const loyaltyProgram = new LoyaltyProgram({
      vendorId,
      companyName: vendor.companyName || 'Unknown Company',
      discountRate,
      promoCode: promoCode.toUpperCase(),
      termsAndConditions,
      brandLogo: brandLogo || null,
      brandDescription: brandDescription || '',
      contactEmail,
      contactPhone: contactPhone || '',
      website: website || '',
      category: category || 'Other',
      status: 'pending'
    });

    await loyaltyProgram.save();

    // Create notifications for admin and events office users
    try {
      const adminsAndEventsOffice = await User.find({
        role: { $in: ['admin', 'events_office'] },
        status: 'active'
      });

      if (adminsAndEventsOffice.length > 0) {
        const notifications = adminsAndEventsOffice.map(user => ({
          user: user._id,
          type: 'loyalty_program_pending',
          message: `New loyalty program application from ${vendor.companyName}`,
          loyaltyProgramId: loyaltyProgram._id,
          title: 'New Loyalty Program Request',
          relatedId: loyaltyProgram._id,
          relatedModel: 'LoyaltyProgram',
          isRead: false
        }));

        await Notification.insertMany(notifications);
        console.log(`✓ Created ${notifications.length} notifications for admin/events office`);
      } else {
        console.warn('⚠ No admin or events office users found to notify');
      }
    } catch (err) {
      console.error('Failed to create admin/events office notifications:', err);
      // Don't fail the application, but log it
    }

    res.status(201).json({
      message: 'Successfully submitted application to GUC Loyalty Program. Waiting for admin approval.',
      loyaltyProgram
    });
  } catch (error) {
    console.error('Error applying to loyalty program:', error);
    
    // Handle duplicate key errors
    if (error.code === 11000) {
      if (error.keyPattern?.promoCode) {
        return res.status(400).json({
          message: 'This promo code is already in use. Please choose a different one.'
        });
      }
      return res.status(400).json({
        message: 'You already have an active loyalty program'
      });
    }
    
    res.status(500).json({
      message: 'Server error while applying to loyalty program',
      error: error.message
    });
  }
};

// Cancel participation in GUC Loyalty Program (Vendor only)
export const cancelLoyaltyProgram = async (req, res) => {
  try {
    const vendorId = req.user.id;

    // Find active or pending loyalty program for this vendor
    const loyaltyProgram = await LoyaltyProgram.findOne({
      vendorId,
      status: { $in: ['active', 'pending'] }
    });

    if (!loyaltyProgram) {
      return res.status(404).json({
        message: 'No active or pending loyalty program found'
      });
    }

    const programId = loyaltyProgram._id;
    const programStatus = loyaltyProgram.status;

    // Delete the loyalty program from database
    await LoyaltyProgram.findByIdAndDelete(programId);
    console.log(`✓ Deleted loyalty program ${programId} (status: ${programStatus}) for vendor ${vendorId}`);

    // Clean up related notifications
    try {
      const deletedNotifications = await Notification.deleteMany({
        loyaltyProgramId: programId
      });
      console.log(`✓ Deleted ${deletedNotifications.deletedCount} related notifications`);
    } catch (err) {
      console.error('Failed to delete related notifications:', err);
      // Don't fail the whole operation
    }

    res.json({
      message: 'Successfully cancelled and removed participation in GUC Loyalty Program'
    });
  } catch (error) {
    console.error('Error cancelling loyalty program:', error);
    res.status(500).json({
      message: 'Server error while cancelling loyalty program',
      error: error.message
    });
  }
};

// Get vendor's loyalty program status
export const getMyLoyaltyProgram = async (req, res) => {
  try {
    const vendorId = req.user.id;

    const loyaltyProgram = await LoyaltyProgram.findOne({
      vendorId,
      status: { $in: ['active', 'pending'] }
    });

    if (!loyaltyProgram) {
      return res.json({ hasProgram: false, program: null });
    }

    res.json({
      hasProgram: true,
      program: loyaltyProgram
    });
  } catch (error) {
    console.error('Error fetching loyalty program:', error);
    res.status(500).json({
      message: 'Server error while fetching loyalty program',
      error: error.message
    });
  }
};

// Get all active loyalty programs (Public - for students/staff to browse)
export const getAllActiveLoyaltyPrograms = async (req, res) => {
  try {
    const { category, search } = req.query;
    
    let query = { status: 'active' };
    
    // Filter by category if provided
    if (category && category !== 'all') {
      query.category = category;
    }
    
    // Search by company name or promo code if provided
    if (search) {
      query.$or = [
        { companyName: { $regex: search, $options: 'i' } },
        { promoCode: { $regex: search, $options: 'i' } },
        { brandDescription: { $regex: search, $options: 'i' } }
      ];
    }

    const programs = await LoyaltyProgram.find(query)
      .populate('vendorId', 'email companyName')
      .sort({ createdAt: -1 });

    res.json(programs);
  } catch (error) {
    console.error('Error fetching loyalty programs:', error);
    res.status(500).json({
      message: 'Server error while fetching loyalty programs',
      error: error.message
    });
  }
};

// Update loyalty program (Vendor only)
export const updateLoyaltyProgram = async (req, res) => {
  try {
    const vendorId = req.user.id;
    const {
      discountRate,
      promoCode,
      termsAndConditions,
      brandLogo,
      brandDescription,
      contactEmail,
      contactPhone,
      website,
      category
    } = req.body;

    // Find active loyalty program
    const loyaltyProgram = await LoyaltyProgram.findOne({
      vendorId,
      status: { $in: ['active', 'pending'] }
    });

    if (!loyaltyProgram) {
      return res.status(404).json({
        message: 'No active or pending loyalty program found'
      });
    }

    // Don't allow updates if program is still pending approval
    if (loyaltyProgram.status === 'pending') {
      return res.status(400).json({
        message: 'Cannot update a loyalty program that is pending approval. Please wait for admin review.'
      });
    }

    // Update fields if provided
    if (discountRate !== undefined) {
      if (discountRate < 1 || discountRate > 100 || !Number.isInteger(discountRate)) {
        return res.status(400).json({
          message: 'Discount rate must be an integer between 1 and 100'
        });
      }
      loyaltyProgram.discountRate = discountRate;
    }

    if (promoCode !== undefined) {
      const promoCodeRegex = /^[A-Z0-9]{3,20}$/;
      if (!promoCodeRegex.test(promoCode.toUpperCase())) {
        return res.status(400).json({
          message: 'Promo code must be 3-20 characters long and contain only letters and numbers'
        });
      }

      // Check if new promo code is already in use by another vendor
      if (promoCode.toUpperCase() !== loyaltyProgram.promoCode) {
        const existingPromoCode = await LoyaltyProgram.findOne({
          promoCode: promoCode.toUpperCase(),
          status: 'active',
          vendorId: { $ne: vendorId }
        });

        if (existingPromoCode) {
          return res.status(400).json({
            message: 'This promo code is already in use. Please choose a different one.'
          });
        }
      }

      loyaltyProgram.promoCode = promoCode.toUpperCase();
    }

    if (termsAndConditions !== undefined) {
      loyaltyProgram.termsAndConditions = termsAndConditions;
    }

    if (brandLogo !== undefined) {
      loyaltyProgram.brandLogo = brandLogo;
    }

    if (brandDescription !== undefined) {
      loyaltyProgram.brandDescription = brandDescription;
    }

    if (contactEmail !== undefined) {
      loyaltyProgram.contactEmail = contactEmail;
    }

    if (contactPhone !== undefined) {
      loyaltyProgram.contactPhone = contactPhone;
    }

    if (website !== undefined) {
      loyaltyProgram.website = website;
    }

    if (category !== undefined) {
      loyaltyProgram.category = category;
    }

    await loyaltyProgram.save();

    res.json({
      message: 'Loyalty program updated successfully',
      loyaltyProgram
    });
  } catch (error) {
    console.error('Error updating loyalty program:', error);
    
    if (error.code === 11000 && error.keyPattern?.promoCode) {
      return res.status(400).json({
        message: 'This promo code is already in use. Please choose a different one.'
      });
    }
    
    res.status(500).json({
      message: 'Server error while updating loyalty program',
      error: error.message
    });
  }
};

// Get all pending loyalty programs (Admin/Events Office only)
export const getPendingLoyaltyPrograms = async (req, res) => {
  try {
    const programs = await LoyaltyProgram.find({ status: 'pending' })
      .populate('vendorId', 'email companyName')
      .sort({ createdAt: -1 });

    res.json(programs);
  } catch (error) {
    console.error('Error fetching pending loyalty programs:', error);
    res.status(500).json({
      message: 'Server error while fetching pending loyalty programs',
      error: error.message
    });
  }
};

// Approve loyalty program (Admin/Events Office only)
export const approveLoyaltyProgram = async (req, res) => {
  try {
    const { id } = req.params;
    const approverId = req.user.id;

    const loyaltyProgram = await LoyaltyProgram.findById(id).populate('vendorId');

    if (!loyaltyProgram) {
      return res.status(404).json({ message: 'Loyalty program not found' });
    }

    if (loyaltyProgram.status !== 'pending') {
      return res.status(400).json({
        message: `Cannot approve a loyalty program with status: ${loyaltyProgram.status}`
      });
    }

    // Update status to active
    loyaltyProgram.status = 'active';
    loyaltyProgram.approvedBy = approverId;
    loyaltyProgram.approvedAt = new Date();
    await loyaltyProgram.save();

    // Get the vendor ID (handle both populated and unpopulated cases)
    const vendorUserId = loyaltyProgram.vendorId?._id || loyaltyProgram.vendorId;

    // Notify the vendor (critical - must succeed)
    if (vendorUserId) {
      try {
        await Notification.create({
          user: vendorUserId,
          type: 'loyalty_program_approved',
          message: `Your loyalty program application has been approved!`,
          loyaltyProgramId: loyaltyProgram._id,
          title: 'Loyalty Program Approved',
          relatedId: loyaltyProgram._id,
          relatedModel: 'LoyaltyProgram',
          isRead: false
        });
        console.log(`✓ Sent approval notification to vendor ${vendorUserId}`);
      } catch (err) {
        console.error('Failed to send vendor notification:', err);
        // Don't fail the whole operation, but log it
      }
    } else {
      console.warn('⚠ No vendorId found for loyalty program', id);
    }

    // Notify all students, staff, TAs, and professors about new loyalty partner
    try {
      const eligibleUsers = await User.find({
        role: { $in: ['student', 'staff', 'ta', 'professor'] },
        status: 'active'
      });

      if (eligibleUsers.length > 0) {
        const notifications = eligibleUsers.map(user => ({
          user: user._id,
          type: 'new_loyalty_partner',
          message: `New loyalty partner: ${loyaltyProgram.companyName} - Get ${loyaltyProgram.discountRate}% off with code ${loyaltyProgram.promoCode}`,
          loyaltyProgramId: loyaltyProgram._id,
          isRead: false
        }));

        await Notification.insertMany(notifications);
        console.log(`✓ Sent ${notifications.length} loyalty partner notifications`);
      }
    } catch (err) {
      console.error('Failed to send mass notifications:', err);
      // Don't fail the whole operation
    }

    res.json({
      message: 'Loyalty program approved successfully',
      loyaltyProgram
    });
  } catch (error) {
    console.error('Error approving loyalty program:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      message: 'Server error while approving loyalty program',
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Reject loyalty program (Admin/Events Office only)
export const rejectLoyaltyProgram = async (req, res) => {
  try {
    const { id } = req.params;
    const rejecterId = req.user.id;
    const { reason } = req.body;

    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({
        message: 'Rejection reason is required'
      });
    }

    const loyaltyProgram = await LoyaltyProgram.findById(id).populate('vendorId');

    if (!loyaltyProgram) {
      return res.status(404).json({ message: 'Loyalty program not found' });
    }

    if (loyaltyProgram.status !== 'pending') {
      return res.status(400).json({
        message: `Cannot reject a loyalty program with status: ${loyaltyProgram.status}`
      });
    }

    // Update status to rejected
    loyaltyProgram.status = 'rejected';
    loyaltyProgram.rejectedBy = rejecterId;
    loyaltyProgram.rejectedAt = new Date();
    loyaltyProgram.rejectionReason = reason;
    await loyaltyProgram.save();

    // Get the vendor ID (handle both populated and unpopulated cases)
    const vendorUserId = loyaltyProgram.vendorId?._id || loyaltyProgram.vendorId;

    // Notify the vendor
    if (vendorUserId) {
      try {
        await Notification.create({
          user: vendorUserId,
          type: 'loyalty_program_rejected',
          message: `Your loyalty program application has been rejected. Reason: ${reason}`,
          loyaltyProgramId: loyaltyProgram._id,
          title: 'Loyalty Program Rejected',
          relatedId: loyaltyProgram._id,
          relatedModel: 'LoyaltyProgram',
          isRead: false
        });
        console.log(`✓ Sent rejection notification to vendor ${vendorUserId}`);
      } catch (err) {
        console.error('Failed to send rejection notification:', err);
        // Don't fail the whole operation
      }
    } else {
      console.warn('⚠ No vendorId found for loyalty program', id);
    }

    res.json({
      message: 'Loyalty program rejected successfully',
      loyaltyProgram
    });
  } catch (error) {
    console.error('Error rejecting loyalty program:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      message: 'Server error while rejecting loyalty program',
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};
