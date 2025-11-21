import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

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
import stripeWebhookRoutes from './routes/stripeWebhook.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Stripe webhook needs raw body - mount BEFORE express.json()
app.use('/api/stripe', stripeWebhookRoutes);

app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

// Serve static files from uploads directory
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

app.use('/api/bazaars', bazaarRoutes);
app.use("/api/vendors", vendorRoutes);
app.use("/api/vendorapplications", vendorApplicationRoutes);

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