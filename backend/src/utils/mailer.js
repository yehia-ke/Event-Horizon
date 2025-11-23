import nodemailer from 'nodemailer'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import QRCode from 'qrcode'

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
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #a78bfa;">Welcome to Event-Horizon!</h2>
      <p>Thank you for registering. Please verify your email address by clicking the button below:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${link}" 
           style="background-color: #a78bfa; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">
          Verify Email Address
        </a>
      </div>
      <p style="color: #666; font-size: 14px;">
        Or copy and paste this link into your browser:<br/>
        <a href="${link}" style="color: #a78bfa;">${link}</a>
      </p>
      <p style="color: #666; font-size: 14px;">
        This link will expire in 24 hours.
      </p>
      <p style="color: #666; font-size: 12px; margin-top: 30px;">
        If you didn't create an account, please ignore this email.
      </p>
    </div>
  `
  const text = `Welcome to Event-Horizon! Please verify your account by visiting: ${link}\n\nThis link will expire in 24 hours.`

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
      html,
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

export async function sendCommentDeletionWarning(to, eventName, reason, commentText) {
  const subject = 'Comment Deletion Warning - Event-Horizon'
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin-bottom: 20px;">
        <h2 style="color: #dc2626; margin: 0;">⚠️ Comment Deletion Warning</h2>
      </div>
      
      <p>Your comment on the event "<strong>${eventName}</strong>" has been removed by an administrator.</p>
      
      <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 5px; padding: 15px; margin: 20px 0;">
        <p style="margin: 0 0 10px 0; color: #666; font-size: 14px;"><strong>Your comment:</strong></p>
        <p style="margin: 0; color: #374151; font-style: italic;">"${commentText}"</p>
      </div>
      
      <p><strong>Reason:</strong> ${reason}</p>
      
      <div style="background-color: #fffbeb; border: 1px solid #fbbf24; border-radius: 5px; padding: 15px; margin: 20px 0;">
        <h3 style="color: #92400e; margin-top: 0;">Community Guidelines Reminder</h3>
        <ul style="color: #78350f; margin: 10px 0;">
          <li>Keep comments respectful and constructive</li>
          <li>Avoid offensive or inappropriate language</li>
          <li>Stay on topic and relevant to the event</li>
          <li>Do not spam or post misleading information</li>
        </ul>
      </div>
      
      <p style="color: #666; font-size: 14px;">
        Please ensure your future comments comply with our community guidelines. 
        Repeated violations may result in account restrictions.
      </p>
      
      <p style="color: #666; font-size: 12px; margin-top: 30px;">
        If you believe this was done in error, please contact support.
      </p>
    </div>
  `
  const text = `
COMMENT DELETION WARNING

Your comment on the event "${eventName}" has been removed by an administrator.

Your comment: "${commentText}"

Reason: ${reason}

Please ensure your future comments comply with our community guidelines:
- Keep comments respectful and constructive
- Avoid offensive or inappropriate language
- Stay on topic and relevant to the event
- Do not spam or post misleading information

Repeated violations may result in account restrictions.

If you believe this was done in error, please contact support.
  `

  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging warning email instead')
    console.log('[mailer] warning email for', to, 'event:', eventName, 'comment:', commentText)
    return
  }

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      to,
      subject,
      html,
      text
    }
    console.log('[mailer] sending warning email', { to: mailOptions.to, from: mailOptions.from })
    const info = await transporter.sendMail(mailOptions)
    console.log('[mailer] sendMail result:', info && (info.messageId || info.response) ? (info.messageId || info.response) : info)
  } catch (err) {
    console.error('[mailer] smtp send failed:')
    if (err && err.stack) console.error(err.stack)
    else console.error(err)
  }
}

export async function sendStatusEmail(to, subject, text) {
  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging status email instead')
    console.log('[mailer] status email to', to, 'subject:', subject, 'text:', text)
    return
  }

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      to,
      subject,
      text
    }
    console.log('[mailer] sending status mail', { to: mailOptions.to, from: mailOptions.from })
    const info = await transporter.sendMail(mailOptions)
    console.log('[mailer] sendMail result:', info && (info.messageId || info.response) ? (info.messageId || info.response) : info)
  } catch (err) {
    console.error('[mailer] smtp send failed when sending status email:')
    if (err && err.stack) console.error(err.stack)
    else console.error(err)
  }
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
  const dateString = !isNaN(dateObj.getTime()) ? dateObj.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }) : sessionData.startDate;
  
  // Format session type nicely (e.g., "cross_circuit" -> "Cross Circuit")
  const typeName = sessionData.sessionType 
    ? sessionData.sessionType.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
    : 'Gym';

  const duration = sessionData.duration ? `${sessionData.duration} hour${sessionData.duration !== 1 ? 's' : ''}` : '';

  // 3. Construct Subject and Body based on Action
  let subject = '';
  let text = '';
  let html = '';

  if (actionType === 'delete') {
    subject = `⚠️ ${typeName} Session Cancelled`;
    text = `Hello,\n\nThis is an important notification that your registered ${typeName} session has been CANCELLED.\n\nSession Details:\n- Type: ${typeName}\n- Originally Scheduled: ${dateString}\n${duration ? `- Duration: ${duration}\n` : ''}\nWe sincerely apologize for any inconvenience this may cause.\n\nIf you have any questions, please contact the Events Office.\n\nBest regards,\nEvent Horizon Team`;
    
    html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: #dc2626; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0;">⚠️ Gym Session Cancelled</h2>
        </div>
        <div style="background-color: white; padding: 20px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <p>Hello,</p>
          <p>This is an important notification that your registered <strong>${typeName}</strong> session has been <strong style="color: #dc2626;">CANCELLED</strong>.</p>
          <div style="background-color: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #991b1b;">Session Details:</h3>
            <ul style="margin: 10px 0; padding-left: 20px;">
              <li><strong>Type:</strong> ${typeName}</li>
              <li><strong>Originally Scheduled:</strong> ${dateString}</li>
              ${duration ? `<li><strong>Duration:</strong> ${duration}</li>` : ''}
            </ul>
          </div>
          <p>We sincerely apologize for any inconvenience this may cause.</p>
          <p>If you have any questions, please contact the Events Office.</p>
          <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;">
          <p style="color: #666; font-size: 14px;">Best regards,<br><strong>Event Horizon Team</strong></p>
        </div>
      </div>
    `;
  } else {
    // Default to update
    subject = `📅 ${typeName} Session Updated`;
    text = `Hello,\n\nThe details for your registered ${typeName} session have been updated.\n\nSession Details:\n- Type: ${typeName}\n- Scheduled: ${dateString}\n${duration ? `- Duration: ${duration}\n` : ''}\nWhat Changed:\nThe session time, duration, or other details have been modified by the Events Office.\n\nPlease log in to your dashboard to view the complete updated information.\n\nBest regards,\nEvent Horizon Team`;
    
    html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
        <div style="background-color: #7c3aed; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0;">📅 Gym Session Updated</h2>
        </div>
        <div style="background-color: white; padding: 20px; border-radius: 0 0 8px 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <p>Hello,</p>
          <p>The details for your registered <strong>${typeName}</strong> session have been <strong style="color: #7c3aed;">updated</strong>.</p>
          <div style="background-color: #f3e8ff; border-left: 4px solid #7c3aed; padding: 15px; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #6d28d9;">Session Details:</h3>
            <ul style="margin: 10px 0; padding-left: 20px;">
              <li><strong>Type:</strong> ${typeName}</li>
              <li><strong>Scheduled:</strong> ${dateString}</li>
              ${duration ? `<li><strong>Duration:</strong> ${duration}</li>` : ''}
            </ul>
          </div>
          <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
            <p style="margin: 0;"><strong>What Changed:</strong></p>
            <p style="margin: 5px 0 0 0;">The session time, duration, or other details have been modified by the Events Office.</p>
          </div>
          <p>Please log in to your dashboard to view the complete updated information.</p>
          <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;">
          <p style="color: #666; font-size: 14px;">Best regards,<br><strong>Event Horizon Team</strong></p>
        </div>
      </div>
    `;
  }

  // 4. Development / No-SMTP Fallback
  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging session notification instead');
    console.log(`[mailer] Action: ${actionType}`);
    console.log(`[mailer] To (BCC): ${recipients.join(', ')}`);
    console.log(`[mailer] Subject: ${subject}`);
    console.log(`[mailer] Text: ${text}`);
    return;
  }

  // 5. Send the Email
  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      bcc: recipients, // Use BCC so students don't see each other's emails (Privacy)
      subject,
      text,
      html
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

export async function sendPaymentReceipt(to, receiptData) {
  const {
    userName,
    eventName,
    eventType,
    amount,
    paymentMethod, // 'stripe' or 'wallet'
    transactionId,
    paymentDate
  } = receiptData;

  const formattedAmount = (amount / 100).toFixed(2); // Convert cents to dollars
  const formattedDate = new Date(paymentDate).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const subject = `Payment Receipt - ${eventName}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
      <div style="background-color: #fff; border-radius: 8px; padding: 30px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <div style="text-align: center; border-bottom: 2px solid #10b981; padding-bottom: 20px; margin-bottom: 30px;">
          <h1 style="color: #10b981; margin: 0; font-size: 28px;">✓ Payment Successful</h1>
          <p style="color: #6b7280; margin: 10px 0 0 0;">Event-Horizon Receipt</p>
        </div>
        
        <div style="margin-bottom: 30px;">
          <p style="color: #374151; margin: 0 0 10px 0;">Dear <strong>${userName}</strong>,</p>
          <p style="color: #6b7280; margin: 0; line-height: 1.6;">
            Thank you for your payment! Your registration for <strong>${eventName}</strong> has been confirmed.
          </p>
        </div>

        <div style="background-color: #f3f4f6; border-radius: 6px; padding: 20px; margin-bottom: 30px;">
          <h2 style="color: #374151; margin: 0 0 20px 0; font-size: 18px;">Payment Details</h2>
          
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px 0; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Event Name:</td>
              <td style="padding: 10px 0; color: #111827; font-weight: 600; text-align: right; border-bottom: 1px solid #e5e7eb;">${eventName}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Event Type:</td>
              <td style="padding: 10px 0; color: #111827; text-align: right; border-bottom: 1px solid #e5e7eb; text-transform: capitalize;">${eventType}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Amount Paid:</td>
              <td style="padding: 10px 0; color: #10b981; font-weight: 700; font-size: 18px; text-align: right; border-bottom: 1px solid #e5e7eb;">$${formattedAmount}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Payment Method:</td>
              <td style="padding: 10px 0; color: #111827; text-align: right; border-bottom: 1px solid #e5e7eb; text-transform: capitalize;">${paymentMethod === 'stripe' ? 'Credit/Debit Card' : 'Wallet'}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #6b7280; border-bottom: 1px solid #e5e7eb;">Transaction ID:</td>
              <td style="padding: 10px 0; color: #111827; font-family: monospace; font-size: 12px; text-align: right; border-bottom: 1px solid #e5e7eb;">${transactionId}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; color: #6b7280;">Date & Time:</td>
              <td style="padding: 10px 0; color: #111827; text-align: right;">${formattedDate}</td>
            </tr>
          </table>
        </div>

        <div style="background-color: #eff6ff; border-left: 4px solid #3b82f6; padding: 15px; margin-bottom: 20px;">
          <p style="color: #1e40af; margin: 0; font-size: 14px;">
            <strong>📧 Keep this email for your records.</strong> This receipt serves as proof of payment and registration.
          </p>
        </div>

        <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 14px; margin: 0;">
            Questions? Contact us at <a href="mailto:support@event-horizon.com" style="color: #10b981; text-decoration: none;">support@event-horizon.com</a>
          </p>
        </div>
      </div>
      
      <div style="text-align: center; padding-top: 20px;">
        <p style="color: #9ca3af; font-size: 12px; margin: 0;">
          Event-Horizon © ${new Date().getFullYear()} | All rights reserved
        </p>
      </div>
    </div>
  `;

  const text = `
Payment Receipt - Event-Horizon

Dear ${userName},

Thank you for your payment! Your registration for ${eventName} has been confirmed.

PAYMENT DETAILS:
----------------
Event Name: ${eventName}
Event Type: ${eventType}
Amount Paid: $${formattedAmount}
Payment Method: ${paymentMethod === 'stripe' ? 'Credit/Debit Card' : 'Wallet'}
Transaction ID: ${transactionId}
Date & Time: ${formattedDate}

Please keep this email for your records. This receipt serves as proof of payment and registration.

Questions? Contact us at support@event-horizon.com

Event-Horizon © ${new Date().getFullYear()}
  `;

  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging payment receipt instead');
    console.log('[mailer] Payment receipt for', to);
    console.log('[mailer] Amount:', formattedAmount, '| Method:', paymentMethod, '| Transaction ID:', transactionId);
    return;
  }

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      to,
      subject,
      html,
      text
    };
    console.log('[mailer] sending payment receipt to', to);
    const info = await transporter.sendMail(mailOptions);
    console.log('[mailer] payment receipt sent:', info.messageId || info.response);
  } catch (err) {
    console.error('[mailer] failed to send payment receipt:');
    if (err && err.stack) console.error(err.stack);
    else console.error(err);
  }
}

export async function sendReceiptEmail(to, receipt) {
  const subject = `Payment receipt - Event Horizon`;
  const text = `Hello,\n\nThank you for your payment. Here are the payment details:\n\nAmount: ${receipt.amount}\nMethod: ${receipt.method || 'N/A'}\nTransaction ID: ${receipt.transactionId}\nPaid at: ${receipt.paidAt}\n\nRegards,\nEvent Horizon`;

  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging receipt email instead');
    console.log('[mailer] receipt email to', to, 'subject:', subject, 'text:', text);
    return;
  }

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      to,
      subject,
      text
    };
    console.log('[mailer] sending receipt mail', { to: mailOptions.to, from: mailOptions.from });
    const info = await transporter.sendMail(mailOptions);
    console.log('[mailer] sendMail result:', info && (info.messageId || info.response) ? (info.messageId || info.response) : info);
  } catch (err) {
    console.error('[mailer] smtp send failed when sending receipt email:');
    if (err && err.stack) console.error(err.stack);
    else console.error(err);
  }
}

export async function sendCertificateEmail(to, userDetails, workshopDetails) {
  const { firstName, lastName, name } = userDetails;
  const { workshopName, startTime, endTime, location } = workshopDetails;
  
  const displayName = firstName && lastName 
    ? `${firstName} ${lastName}` 
    : name || to;
  
  const startDate = new Date(startTime).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  const timeRange = `${new Date(startTime).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  })} - ${new Date(endTime).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  })}`;

  const subject = `Certificate of Attendance - ${workshopName}`;
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Georgia', serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
        .certificate-container { max-width: 800px; margin: 0 auto; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 3px; border-radius: 15px; box-shadow: 0 10px 30px rgba(0,0,0,0.3); }
        .certificate { background: white; padding: 60px 40px; border-radius: 12px; text-align: center; }
        .header { border-bottom: 3px solid #a78bfa; padding-bottom: 20px; margin-bottom: 30px; }
        .title { font-size: 42px; color: #271E37; font-weight: bold; letter-spacing: 2px; margin: 0; text-transform: uppercase; }
        .subtitle { font-size: 18px; color: #666; margin-top: 10px; font-style: italic; }
        .main-text { font-size: 20px; color: #333; line-height: 1.8; margin: 30px 0; }
        .recipient-name { font-size: 36px; color: #7c3aed; font-weight: bold; margin: 25px 0; text-decoration: underline; text-decoration-color: #a78bfa; }
        .workshop-name { font-size: 28px; color: #271E37; font-weight: bold; margin: 20px 0; }
        .details { background: #f8f5ff; padding: 25px; border-radius: 8px; margin: 30px 0; border-left: 4px solid #7c3aed; }
        .detail-item { font-size: 16px; color: #555; margin: 12px 0; text-align: left; }
        .detail-label { font-weight: bold; color: #271E37; display: inline-block; width: 120px; }
        .footer { margin-top: 40px; padding-top: 30px; border-top: 2px solid #e0e0e0; }
        .signature-line { border-top: 2px solid #333; width: 300px; margin: 50px auto 10px; }
        .signature-text { font-size: 16px; color: #666; font-style: italic; }
        .logo { font-size: 24px; color: #7c3aed; font-weight: bold; margin-bottom: 10px; }
        .seal { display: inline-block; width: 100px; height: 100px; border: 4px solid #7c3aed; border-radius: 50%; margin: 20px 0; padding: 20px; }
        .seal-text { font-size: 14px; color: #7c3aed; font-weight: bold; line-height: 1.3; }
      </style>
    </head>
    <body>
      <div class="certificate-container">
        <div class="certificate">
          <div class="header">
            <div class="logo">🎓 Event-Horizon</div>
            <div class="title">Certificate of Attendance</div>
            <div class="subtitle">This is to certify that</div>
          </div>
          
          <div class="recipient-name">${displayName}</div>
          
          <div class="main-text">
            has successfully attended and completed
          </div>
          
          <div class="workshop-name">${workshopName}</div>
          
          <div class="details">
            <div class="detail-item">
              <span class="detail-label">Date:</span> ${startDate}
            </div>
            <div class="detail-item">
              <span class="detail-label">Time:</span> ${timeRange}
            </div>
            <div class="detail-item">
              <span class="detail-label">Location:</span> ${location}
            </div>
          </div>
          
          <div class="seal">
            <div class="seal-text">Official Certificate ${new Date().getFullYear()}</div>
          </div>
          
          <div class="footer">
            <div class="signature-line"></div>
            <div class="signature-text">Event-Horizon Administration</div>
            <p style="color: #999; font-size: 12px; margin-top: 20px;">
              Certificate ID: EH-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}
            </p>
          </div>
        </div>
      </div>
      
      <div style="max-width: 800px; margin: 20px auto; text-align: center; color: #666; font-size: 14px;">
        <p>Congratulations on completing the workshop! This certificate serves as proof of your attendance.</p>
        <p>You can save this email or print this certificate for your records.</p>
      </div>
    </body>
    </html>
  `;

  const text = `
CERTIFICATE OF ATTENDANCE

This is to certify that

${displayName}

has successfully attended and completed

${workshopName}

Date: ${startDate}
Time: ${timeRange}
Location: ${location}

Event-Horizon © ${new Date().getFullYear()}
Certificate ID: EH-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}

Congratulations on completing the workshop!
  `;

  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging certificate instead');
    console.log('[mailer] Certificate for', displayName, '|', workshopName);
    return;
  }

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      to,
      subject,
      html,
      text
    };
    console.log('[mailer] sending certificate to', to, 'for workshop:', workshopName);
    const info = await transporter.sendMail(mailOptions);
    console.log('[mailer] certificate sent:', info.messageId || info.response);
  } catch (err) {
    console.error('[mailer] failed to send certificate:');
    if (err && err.stack) console.error(err.stack);
    else console.error(err);
  }
}

export async function sendQrCodesEmail(to, application) {
  // application: an object with _id and attendees array (each has name/email)
  if (!transporter) {
    console.log('[mailer] SMTP not configured; logging QR codes for', to);
    if (application && Array.isArray(application.attendees)) {
      application.attendees.forEach((att, idx) => {
        const payload = JSON.stringify({ applicationId: application._id, attendeeIndex: idx, name: att.name, email: att.email });
        console.log(`[mailer] QR payload for attendee ${idx}:`, payload);
      });
    }
    return;
  }

  try {
    const attachments = [];
    if (application && Array.isArray(application.attendees)) {
      for (let i = 0; i < application.attendees.length; i++) {
        const att = application.attendees[i];
        const payload = JSON.stringify({ applicationId: application._id, attendeeIndex: i, name: att.name, email: att.email });
        // generate png buffer
        try {
          const buf = await QRCode.toBuffer(payload, { type: 'png', width: 300 });
          attachments.push({
            filename: `attendee-${i + 1}.png`,
            content: buf,
            contentType: 'image/png'
          });
        } catch (e) {
          console.error('[mailer] failed to generate QR for attendee', i, e);
        }
      }
    }

    const subject = `QR codes for registered attendees - Event Horizon`;
    const text = `Hello,

Please find attached the QR codes for each registered attendee for your application (${application._id}). This QR contains application ID, email and name. This should be scanned at the entrance.

Regards,
Events Office`;

    const mailOptions = {
      from: process.env.SMTP_FROM || smtpUser,
      to,
      subject,
      text,
      attachments
    };

    console.log('[mailer] sending QR codes mail', { to: mailOptions.to, from: mailOptions.from, attachments: attachments.length });
    const info = await transporter.sendMail(mailOptions);
    console.log('[mailer] sendMail result:', info && (info.messageId || info.response) ? (info.messageId || info.response) : info);
  } catch (err) {
    console.error('[mailer] smtp send failed when sending QR codes email:');
    if (err && err.stack) console.error(err.stack)
    else console.error(err)
  }
}
