import nodemailer from 'nodemailer'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

// Ensure environment variables are loaded for this module even if import order
// means dotenv wasn't run earlier. First try default load, then fallback to
// explicit backend root .env (relative to this file).
dotenv.config()
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const fallbackEnvPath = path.resolve(__dirname, '../../.env')
if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
  const result = dotenv.config({ path: fallbackEnvPath })
  if (result.parsed) {
    console.log('[mailer] loaded .env from', fallbackEnvPath)
  } else if (result.error) {
    // don't treat as fatal, just log
    console.log('[mailer] dotenv fallback could not load', fallbackEnvPath)
  }
}

// Helper: normalize env values by trimming and stripping surrounding quotes
function normalizeEnv(raw) {
  if (raw === undefined || raw === null) return undefined
  const s = String(raw).trim()
  // remove surrounding single or double quotes if present
  return s.replace(/^['"]|['"]$/g, '')
}
// Configure transporter using env vars. Default host is Gmail SMTP.
const smtpHost = normalizeEnv(process.env.SMTP_HOST) || 'smtp.gmail.com'
const smtpPort = Number(normalizeEnv(process.env.SMTP_PORT) || '587') || 587
const smtpUser = normalizeEnv(process.env.SMTP_USER)
const smtpPass = normalizeEnv(process.env.SMTP_PASS) ? normalizeEnv(process.env.SMTP_PASS).replace(/\s+/g, '') : undefined

let transporter = null
if (smtpUser && smtpPass) {
  // Log config (mask secrets) so it's easier to debug in development
  try {
    console.log('[mailer] SMTP config:', {
      host: smtpHost,
      port: smtpPort,
      user: smtpUser,
      passSet: Boolean(smtpPass),
      passLen: smtpPass ? smtpPass.length : 0,
      secure: smtpPort === 465
    })
  } catch (e) {
    // non-fatal
  }

  transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465, // true for 465, false for other ports
    auth: { user: smtpUser, pass: smtpPass }
  })

  transporter.verify().then(() => {
    console.log('[mailer] SMTP transporter verified')
  }).catch((err) => {
    console.warn('[mailer] SMTP transporter verification failed:')
    if (err && err.stack) console.warn(err.stack)
    else console.warn(err)
  })
} else {
  console.warn('[mailer] SMTP not configured: missing user or pass')
  console.warn('[mailer] SMTP env summary:', {
    host: smtpHost,
    port: smtpPort,
    userSet: Boolean(smtpUser),
    passSet: Boolean(smtpPass)
  })
}

export async function sendVerificationEmail(to, link) {
  const subject = 'Verify your Event-Horizon account'
  const text = `Please verify your account by visiting: ${link}`

  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging verification link instead')
    console.log('[mailer] verification link for', to, link)
    return
  }

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      to,
      subject,
      text
    }
    console.log('[mailer] sending mail', { to: mailOptions.to, from: mailOptions.from })
    const info = await transporter.sendMail(mailOptions)
    console.log('[mailer] sendMail result:', info && (info.messageId || info.response) ? (info.messageId || info.response) : info)
  } catch (err) {
    console.error('[mailer] smtp send failed:')
    if (err && err.stack) console.error(err.stack)
    else console.error(err)
    console.log('[mailer] verification link for', to, link)
  }
}

export function isSmtpConfigured() {
  return Boolean(transporter)
}

/**
 * Sends a notification email to all participants of a session.
 * * @param {Array} participants - Array of participant objects (must contain .email)
 * @param {'update'|'delete'} actionType - The type of action triggering the email
 * @param {Object} sessionData - The session object (must contain sessionType and startDate)
 */
export async function sendSessionNotification(participants, actionType, sessionData) {
  // 1. Safety Checks
  if (!participants || participants.length === 0) {
    return; // No one to email
  }

  // Extract valid emails only
  const recipients = participants
    .map(p => p.email)
    .filter(email => email && typeof email === 'string');

  if (recipients.length === 0) {
    console.warn('[mailer] No valid email addresses found for participants');
    return;
  }

  // 2. Format Data for the Email
  // Ensure we handle date objects or date strings safely
  const dateObj = new Date(sessionData.startDate);
  const dateString = !isNaN(dateObj) ? dateObj.toLocaleString() : sessionData.startDate;
  const typeName = sessionData.sessionType ? sessionData.sessionType.toUpperCase() : 'GYM';

  // 3. Construct Subject and Body based on Action
  let subject = '';
  let text = '';

  if (actionType === 'delete') {
    subject = `IMPORTANT: ${typeName} Session Cancelled`;
    text = `Hello,\n\nThis is a notification that the ${typeName} session scheduled for ${dateString} has been CANCELLED by the administration.\n\nWe apologize for the inconvenience.`;
  } else {
    // Default to update
    subject = `UPDATE: ${typeName} Session Details Changed`;
    text = `Hello,\n\nThe details for the ${typeName} session scheduled for ${dateString} have been updated (Time, Duration, or Capacity).\n\nPlease log in to your dashboard to view the changes.`;
  }

  // 4. Development / No-SMTP Fallback
  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging session notification instead');
    console.log(`[mailer] Action: ${actionType}`);
    console.log(`[mailer] To (BCC): ${recipients.join(', ')}`);
    console.log(`[mailer] Subject: ${subject}`);
    return;
  }

  // 5. Send the Email
  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      bcc: recipients, // Use BCC so students don't see each other's emails (Privacy)
      subject,
      text
    };

    console.log(`[mailer] sending session ${actionType} notification to ${recipients.length} users`);
    const info = await transporter.sendMail(mailOptions);
    console.log('[mailer] notification sent:', info.messageId || info.response);
  } catch (err) {
    console.error('[mailer] failed to send session notification:');
    if (err && err.stack) console.error(err.stack);
    else console.error(err);
  }
}