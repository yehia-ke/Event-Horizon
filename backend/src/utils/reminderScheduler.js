import { createEventReminders } from '../controllers/notificationController.js';

// Run every 1 minute
const INTERVAL_MS = 60 * 1000;

let reminderInterval = null;

export function startReminderScheduler() {
  if (reminderInterval) {
    console.log('Reminder scheduler already running');
    return;
  }

  console.log('Starting event reminder scheduler...');
  
  // Run immediately on startup
  createEventReminders();
  
  // Then run every minute
  reminderInterval = setInterval(() => {
    console.log('Running scheduled event reminder creation...');
    createEventReminders();
  }, INTERVAL_MS);

  console.log(`Event reminder scheduler started (runs every ${INTERVAL_MS / 1000} seconds)`);
}

export function stopReminderScheduler() {
  if (reminderInterval) {
    clearInterval(reminderInterval);
    reminderInterval = null;
    console.log('Event reminder scheduler stopped');
  }
}
