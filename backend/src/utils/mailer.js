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
