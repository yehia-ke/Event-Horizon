import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

import authRoutes from './routes/auth.js';
import courtRoutes from './routes/court.js';
import sessionRoutes from './routes/session.js';
import userRoutes from './routes/user.js';
import signupRequestRoutes from './routes/signupRequests.js';
import vendorApplicationRoutes from './routes/vendorApplications.js';
import debugRoutes from './routes/debug.js';
import conferenceRoutes from './routes/conference.js';
import eventRoutes from './routes/eventRoutes.js';
import bazaarRoutes from './routes/bazaarRoutes.js';
import vendorRoutes from './routes/vendorRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';
import paymentRoutes from './routes/payment.js';
import notificationRoutes from './routes/notifications.js';
import loyaltyProgramRoutes from './routes/loyaltyProgram.js';
import salesRoutes from './routes/sales.js';
import pollsRoutes from './routes/polls.js';
import documentsRoutes from './routes/documents.js';
import awgRoutes from './routes/awgRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import chatbotRoutes from './routes/chatbotRoutes.js';

const app = express();

app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/courts', courtRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/signup-requests', signupRequestRoutes);
app.use('/api/vendor-applications', vendorApplicationRoutes);
app.use('/api/debug', debugRoutes);
app.use('/api/conferences', conferenceRoutes);

// ...existing code...
app.use('/api/favorites', favoriteRoutes);

app.use('/api/bazaars', bazaarRoutes);
app.use("/api/vendors", vendorRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/payments', paymentRoutes);
app.use("/api/vendorapplications", vendorApplicationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/loyalty-program', loyaltyProgramRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/polls', pollsRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/awg', awgRoutes);
app.use('/api', complaintRoutes);
app.use('/api/chatbot', chatbotRoutes);

// Not found
app.use((req, res, next) => {
  res.status(404).json({ message: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server Error' });
});

export default app;