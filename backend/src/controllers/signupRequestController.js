import { SignupRequest } from '../models/SignupRequest.js';
import { User } from '../models/User.js';
import jwt from 'jsonwebtoken'
import { sendVerificationEmail } from '../utils/mailer.js'

export async function createRequest(req, res, next) {
  try {
    const { role, email, passwordHash, data } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(409).json({ message: 'Email already used' });

    const existingReq = await SignupRequest.findOne({ email, status: 'pending' });
    if (existingReq) return res.status(409).json({ message: 'Signup request already pending' });

    const reqDoc = await SignupRequest.create({ role, email, passwordHash, data });
    res.status(201).json({ request: reqDoc });
  } catch (err) { next(err); }
}

export async function listRequests(req, res, next) {
  try {
    // Allow optional status query (pending/approved/rejected/completed). Default to pending.
    const status = String(req.query.status || 'pending')
    const filter = { status }
    const requests = await SignupRequest.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ requests });
  } catch (err) { next(err); }
}

export async function approveRequest(req, res, next) {
  try {
    const { id } = req.params;
    const reqDoc = await SignupRequest.findById(id);
    if (!reqDoc) return res.status(404).json({ message: 'Request not found' });
    if (reqDoc.status !== 'pending') return res.status(400).json({ message: 'Request already processed' });

    // Mark request as approved but DO NOT create the User yet. The User will be
    // created only when the recipient clicks the verification link.
    reqDoc.status = 'approved'
    
    // Generate a verification token that references the signup request id.
    const token = jwt.sign({ signupRequestId: reqDoc._id.toString(), t: 'approve' }, process.env.JWT_SECRET || 'dev', { expiresIn: '7d' })
    const link = `${process.env.FRONTEND_BASE || 'http://localhost:5173'}/verify-email?token=${token}`
    
    // Store the token and link on the request for admin viewing
    reqDoc.verificationToken = token
    reqDoc.verificationLink = link
    reqDoc.verificationSentAt = new Date()
    await reqDoc.save()

    // Try to send the verification email to the applicant; if it fails log it.
    try {
      await sendVerificationEmail(reqDoc.email, link)
    } catch (err) {
      console.error('Failed to send verification email for approved request', err)
    }

    // Return the link in the response so admins can copy/view it in the UI
    res.json({ ok: true, link })
  } catch (err) { next(err); }
}

export async function rejectRequest(req, res, next) {
  try {
    const { id } = req.params;
    const reqDoc = await SignupRequest.findById(id);
    if (!reqDoc) return res.status(404).json({ message: 'Request not found' });
    if (reqDoc.status !== 'pending') return res.status(400).json({ message: 'Request already processed' });
    // delete the rejected request to remove it from pending
    await reqDoc.deleteOne();
    res.json({ ok: true });
  } catch (err) { next(err); }
}
