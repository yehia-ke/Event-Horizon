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
