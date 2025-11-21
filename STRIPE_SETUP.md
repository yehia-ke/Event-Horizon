# Stripe Payment Integration Setup Guide

## What Changed

### Backend Changes:
1. **QR codes now sent ONLY after payment** (not on acceptance)
2. **Stripe payment integration** replaces mock payment
3. New files created:
   - `backend/src/controllers/stripeController.js` - Stripe payment logic
   - `backend/src/routes/stripeWebhook.js` - Webhook handler

### Frontend Changes:
- Payment button now redirects to Stripe checkout page
- Success/cancel redirect handling added
- Payment modal removed (Stripe handles the payment UI)

---

## Setup Steps

### 1. Get Stripe API Keys

1. Go to https://dashboard.stripe.com/register (create account if needed)
2. Switch to **Test Mode** (toggle in top right)
3. Go to **Developers > API Keys**
4. Copy your **Secret Key** (starts with `sk_test_...`)
5. Copy your **Publishable Key** (starts with `pk_test_...`)

### 2. Update .env File

Open `backend/.env` and replace the placeholder keys:

```env
STRIPE_SECRET_KEY=sk_test_YOUR_ACTUAL_KEY_HERE
STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE
```

### 3. Setup Stripe Webhook (for local testing)

#### Option A: Use Stripe CLI (Recommended for local testing)

1. Install Stripe CLI:
   ```bash
   # On Ubuntu/Linux
   wget https://github.com/stripe/stripe-cli/releases/download/v1.19.4/stripe_1.19.4_linux_x86_64.tar.gz
   tar -xvf stripe_1.19.4_linux_x86_64.tar.gz
   sudo mv stripe /usr/local/bin/
   
   # Verify installation
   stripe --version
   ```

2. Login to Stripe:
   ```bash
   stripe login
   ```

3. Forward webhooks to your local server:
   ```bash
   stripe listen --forward-to http://localhost:4000/api/stripe/webhook
   ```
   
   This will output your webhook secret (`whsec_...`). Copy it to your `.env` file.

4. Keep this terminal running while testing!

#### Option B: Use ngrok (Alternative)

1. Install ngrok: https://ngrok.com/download
2. Run: `ngrok http 4000`
3. Copy the https URL (e.g., `https://abc123.ngrok.io`)
4. In Stripe Dashboard > Developers > Webhooks:
   - Click "Add endpoint"
   - URL: `https://abc123.ngrok.io/api/stripe/webhook`
   - Events: Select `checkout.session.completed`
   - Copy the webhook secret to `.env`

---

## Testing the Payment Flow

### 1. Start the Backend
```bash
cd backend
npm run dev
```

### 2. Start Stripe Webhook Listener (if using Stripe CLI)
In a separate terminal:
```bash
stripe listen --forward-to http://localhost:4000/api/stripe/webhook
```

### 3. Start the Frontend
```bash
cd frontend
npm run dev
```

### 4. Test Payment

1. **Apply for booth/bazaar** as a vendor
2. **Admin accepts** the application (via admin dashboard)
3. Vendor receives acceptance email (no QR codes yet)
4. **Vendor clicks "Pay Participation Fee"**
5. Redirected to Stripe checkout page
6. Use test card: `4242 4242 4242 4242`
   - Expiry: Any future date (e.g., 12/34)
   - CVC: Any 3 digits (e.g., 123)
   - ZIP: Any 5 digits (e.g., 12345)
7. Complete payment
8. Redirected back to vendor dashboard
9. **Receipt + QR codes sent via email**

### Stripe Test Cards

| Card Number         | Result  | Description                    |
|---------------------|---------|--------------------------------|
| 4242 4242 4242 4242 | Success | Standard successful payment    |
| 4000 0000 0000 0002 | Decline | Card declined                  |
| 4000 0025 0000 3155 | 3D Secure | Requires authentication      |

---

## API Endpoints

### New Stripe Endpoints

**Create Payment Session**
```
POST /api/vendors/applications/:id/create-payment-session
Authorization: Bearer <token>

Response: { sessionId: "cs_...", url: "https://checkout.stripe.com/..." }
```

**Verify Payment** (optional, for frontend polling)
```
GET /api/vendors/applications/payment/verify/:sessionId
Authorization: Bearer <token>

Response: { paid: true/false, application: {...}, transactionId: "..." }
```

**Webhook** (Stripe calls this automatically)
```
POST /api/stripe/webhook
Header: stripe-signature

Payload: Stripe event object
```

---

## Environment Variables Reference

```env
# Stripe (get from https://dashboard.stripe.com/test/apikeys)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Frontend base URL (for redirect after payment)
FRONTEND_BASE=http://localhost:5000
```

---

## Troubleshooting

### Webhook not receiving events
- Check Stripe CLI is running: `stripe listen --forward-to http://localhost:4000/api/stripe/webhook`
- Check backend logs for webhook errors
- Verify webhook secret in `.env` matches CLI output

### Payment succeeds but QR codes not sent
- Check backend logs for `[stripe-webhook]` messages
- Verify SMTP is configured correctly in `.env`
- Check email spam folder

### "No checkout URL received"
- Verify `STRIPE_SECRET_KEY` is set in `.env`
- Check backend logs for Stripe API errors
- Ensure Stripe account is in test mode

### Frontend redirect issues
- Verify `FRONTEND_BASE` in `.env` matches your frontend URL
- Check browser console for errors

---

## Production Deployment

Before deploying to production:

1. Switch to **Live Mode** in Stripe Dashboard
2. Get **Live API Keys** (start with `sk_live_...`)
3. Update `.env` with live keys
4. Setup webhook endpoint in Stripe Dashboard pointing to your production URL
5. Update `FRONTEND_BASE` to production URL
6. Test thoroughly with real cards (small amounts)

---

## How It Works

1. **Vendor requests payment** → Backend creates Stripe Checkout Session
2. **Vendor redirected to Stripe** → Enters card details on Stripe's secure page
3. **Payment processed** → Stripe charges the card
4. **Webhook fired** → Stripe notifies your backend via webhook
5. **Backend updates DB** → Marks application as paid
6. **Emails sent** → Receipt + QR codes sent to vendor
7. **Vendor redirected back** → Returns to vendor dashboard with success message

---

## Security Notes

- Never expose `STRIPE_SECRET_KEY` in frontend code
- Webhook signature verification prevents unauthorized requests
- Stripe handles all PCI compliance (no card data touches your server)
- Always validate webhook signatures before processing

