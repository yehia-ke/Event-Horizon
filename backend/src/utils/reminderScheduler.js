import { createEventReminders, sendAutomaticWorkshopCertificates } from '../controllers/notificationController.js';

// Run every 1 minute
const INTERVAL_MS = 60 * 1000;

let reminderInterval = null;

export function startReminderScheduler() {
  if (reminderInterval) {
    return;
  }
  
  // Run immediately on startup
  createEventReminders();
  sendAutomaticWorkshopCertificates();
  
  // Then run every minute
  reminderInterval = setInterval(() => {
    createEventReminders();
    sendAutomaticWorkshopCertificates();
  }, INTERVAL_MS);
}

export function stopReminderScheduler() {
  if (reminderInterval) {
    clearInterval(reminderInterval);
    reminderInterval = null;
  }
}
