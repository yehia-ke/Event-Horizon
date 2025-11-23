import dotenv from 'dotenv';
dotenv.config();
import app from './app.js';
import { connectDB } from './config/db.js';
import { startReminderScheduler } from './utils/reminderScheduler.js';

const PORT = process.env.PORT || 4000;

async function bootstrap() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
  
  // Start the event reminder scheduler
  startReminderScheduler();
}
bootstrap();
