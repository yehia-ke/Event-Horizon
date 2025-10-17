import express from 'express';
import morgan from 'morgan';
import cors from 'cors';

import authRoutes from './routes/auth.js';
import courtRoutes from './routes/court.js';
import eventRoutes from './routes/event.js';
import sessionRoutes from './routes/session.js';
import userRoutes from './routes/user.js';
import signupRequestRoutes from './routes/signupRequests.js';
import vendorParticipationRoutes from './routes/vendorParticipation.js';
import debugRoutes from './routes/debug.js';
import conferenceRoutes from './routes/conference.js';

const app = express();

app.use(morgan('dev'));
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/courts', courtRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/signup-requests', signupRequestRoutes);
app.use('/api/vendor-participation', vendorParticipationRoutes);
app.use('/api/debug', debugRoutes);
app.use('/api/conferences', conferenceRoutes);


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