import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

// Load env (same behavior as mailer)
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const parentEnv = path.resolve(__dirname, '../.env')
dotenv.config()
if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
  dotenv.config({ path: parentEnv })
}

import { sendStatusEmail, isSmtpConfigured } from '../src/utils/mailer.js'

const to = process.env.TEST_EMAIL || 'vendor@vendor.com'
const subject = 'Test — Vendor application status notification'
const text = `Hello Vendor,\n\nThis is a test notification from Event-Horizon to verify the mailer configuration.\n\nIf you see this, email sending works.\n\nRegards,\nEvent-Horizon`

;(async () => {
  try {
    console.log('[test-send-email] SMTP configured?', isSmtpConfigured())
    await sendStatusEmail(to, subject, text)
    console.log('[test-send-email] Done')
  } catch (err) {
    console.error('[test-send-email] Error sending test email:', err)
    process.exit(1)
  }
})()
