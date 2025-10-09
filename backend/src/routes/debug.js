import { Router } from 'express'
import { isSmtpConfigured } from '../utils/mailer.js'
import { sendVerificationEmail } from '../utils/mailer.js'

const TEST_ADDRESS = 'kolkomank@gmail.com'

const router = Router()

router.get('/smtp', (req, res) => {
  res.json({ smtp: isSmtpConfigured() })
})

router.get('/smtp-test', async (req, res) => {
  if (!isSmtpConfigured()) return res.status(400).json({ ok: false, message: 'SMTP not configured' })
  try {
    const link = `${process.env.FRONTEND_BASE || 'http://localhost:5173'}/verify-email?test=1`
    await sendVerificationEmail(TEST_ADDRESS, link)
    res.json({ ok: true, to: TEST_ADDRESS })
  } catch (err) {
    console.error('smtp-test failed', err)
    res.status(500).json({ ok: false, message: String(err) })
  }
})

export default router
