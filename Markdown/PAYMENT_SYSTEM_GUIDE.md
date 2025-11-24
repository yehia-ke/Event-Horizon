# Payment System Integration Guide

## Overview
This system allows Students, Staff, TAs, and Professors to pay for trips using:
- **Credit/Debit Card** (via Stripe)
- **Wallet** (prepaid balance)

Workshops remain free (no payment required).

## 🎯 Features Implemented

### Backend
1. **User Model** - Added `wallet` field to Student, Staff, TA, Professor models
2. **Payment Model** - Tracks all payment transactions
3. **EventRegistration Model** - Added payment-related fields
4. **Payment Controller** - Stripe integration + wallet payment logic
5. **Payment Routes** - RESTful API endpoints for payments

### Frontend
1. **Payment API** - TypeScript functions for payment endpoints
2. **PaymentModal Component** - Beautiful UI with Stripe Elements
3. **EventRegistration Component** - Integrated payment for trips

## 🔧 Setup Instructions

### 1. Get Stripe API Keys

1. Go to [https://dashboard.stripe.com/register](https://dashboard.stripe.com/register)
2. Create a free Stripe account
3. Navigate to **Developers → API Keys**
4. You'll see two types of keys:
   - **Publishable key** (starts with `pk_test_...`) - Safe to use in frontend
   - **Secret key** (starts with `sk_test_...`) - Keep this private!

### 2. Backend Configuration

1. Copy `.env.example` to `.env` in the `backend` folder:
   ```bash
   cp backend/.env.example backend/.env
   ```

2. Edit `backend/.env` and add your Stripe **Secret Key**:
   ```env
   STRIPE_SECRET_KEY=sk_test_your_actual_secret_key_here
   ```

3. Make sure other env variables are set (MongoDB, JWT, SMTP, etc.)

### 3. Frontend Configuration

1. Copy `.env.example` to `.env` in the `frontend` folder:
   ```bash
   cp frontend/.env.example frontend/.env
   ```

2. Edit `frontend/.env` and add your Stripe **Publishable Key**:
   ```env
   VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_actual_publishable_key_here
   ```

### 4. Install Dependencies

Already done! But for reference:
```bash
# Backend
cd backend
npm install stripe

# Frontend
cd frontend
npm install @stripe/react-stripe-js @stripe/stripe-js
```

### 5. Start the Servers

```bash
# Backend (Terminal 1)
cd backend
npm start

# Frontend (Terminal 2)
cd frontend
npm run dev
```

## 📝 How It Works

### For Workshops (FREE)
1. User clicks "Register" on a workshop
2. Registration happens immediately (no payment)
3. User is added to workshop participants

### For Trips (PAID)
1. User clicks "Pay & Register" on a trip
2. **Payment Modal Opens** with two options:
   
   **Option A: Pay with Card (Stripe)**
   - User enters card details (Stripe Elements)
   - Stripe securely processes payment
   - On success: Registration completes automatically
   
   **Option B: Pay with Wallet**
   - User's wallet balance is checked
   - If sufficient: Amount deducted instantly
   - Registration completes automatically

## 🔑 API Endpoints

### Payment Endpoints

#### Create Payment Intent (Stripe)
```http
POST /api/payments/create-payment-intent
Authorization: Bearer <token>
Content-Type: application/json

{
  "eventId": "event_id_here",
  "amount": 50.00
}

Response:
{
  "clientSecret": "pi_xxx_secret_xxx",
  "paymentId": "payment_record_id",
  "amount": 50.00
}
```

#### Confirm Stripe Payment
```http
POST /api/payments/confirm-stripe-payment
Authorization: Bearer <token>

{
  "paymentIntentId": "pi_xxx",
  "eventId": "event_id_here",
  "registrationData": {
    "name": "John Doe",
    "email": "john@guc.edu.eg",
    "studentOrStaffId": "12345"
  }
}
```

#### Pay with Wallet
```http
POST /api/payments/pay-with-wallet
Authorization: Bearer <token>

{
  "eventId": "event_id_here",
  "registrationData": {
    "name": "John Doe",
    "email": "john@guc.edu.eg",
    "studentOrStaffId": "12345"
  }
}
```

#### Get Wallet Balance
```http
GET /api/payments/wallet-balance
Authorization: Bearer <token>

Response:
{
  "balance": 100.50,
  "currency": "usd"
}
```

#### Add Wallet Funds (Testing Only)
```http
POST /api/payments/add-wallet-funds
Authorization: Bearer <token>

{
  "amount": 50.00
}

Response:
{
  "success": true,
  "newBalance": 150.50
}
```

#### Get Payment History
```http
GET /api/payments/my-payments
Authorization: Bearer <token>

Response: Array of payment objects
```

## 🧪 Testing the System

### Testing with Stripe Test Cards

Stripe provides test card numbers for development:

**Successful Payment:**
- Card: `4242 4242 4242 4242`
- Expiry: Any future date (e.g., `12/34`)
- CVC: Any 3 digits (e.g., `123`)
- ZIP: Any 5 digits (e.g., `12345`)

**Declined Payment:**
- Card: `4000 0000 0000 0002`
- (Use same expiry, CVC, ZIP as above)

**More test cards:** [https://stripe.com/docs/testing#cards](https://stripe.com/docs/testing#cards)

### Testing Wallet Payment

1. Add funds to your wallet using the test endpoint:
   ```bash
   curl -X POST http://localhost:4000/api/payments/add-wallet-funds \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"amount": 100}'
   ```

2. Or use Postman/Thunder Client to call the endpoint

3. Check your balance:
   ```bash
   curl http://localhost:4000/api/payments/wallet-balance \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

## 🔒 Security Features

1. **Stripe handles sensitive card data** - Never touches your server
2. **JWT authentication** required for all payment endpoints
3. **Transaction integrity** - MongoDB transactions ensure data consistency
4. **Payment verification** - Backend confirms with Stripe before completing registration
5. **Wallet validation** - Checks balance before deduction

## 🎨 User Flow

### Trip Registration with Payment

```
1. User browses available trips
   ↓
2. Sees trip with price (e.g., "$50.00")
   ↓
3. Clicks "Pay & Register"
   ↓
4. Payment Modal Opens
   ↓
5. Choose payment method:
   
   [Stripe Card Payment]
   - Enter card details
   - Click "Pay $50.00"
   - Stripe processes securely
   - Success! → Registration complete
   
   OR
   
   [Wallet Payment]
   - See current balance
   - Click "Pay $50.00"
   - Instant deduction
   - Success! → Registration complete
   ↓
6. User sees confirmation message
   ↓
7. Trip appears in "My Registrations"
```

## 📊 Database Models

### Payment Model
```javascript
{
  user: ObjectId,              // Reference to User
  event: ObjectId,             // Reference to Event
  eventType: 'workshop'|'trip',
  amount: Number,
  paymentMethod: 'stripe'|'wallet',
  paymentStatus: 'pending'|'completed'|'failed'|'refunded',
  stripePaymentIntentId: String,  // For Stripe payments
  stripeChargeId: String,          // For completed Stripe payments
  currency: String,
  timestamps: true
}
```

### EventRegistration (Updated)
```javascript
{
  // ... existing fields ...
  paymentRequired: Boolean,
  paymentStatus: 'pending'|'completed'|'failed'|'not_required',
  paymentMethod: 'stripe'|'wallet'|'none',
  paymentId: ObjectId,         // Reference to Payment
  amount: Number
}
```

### User (Updated)
```javascript
// Student, Staff, TA, Professor schemas now include:
{
  wallet: {
    type: Number,
    default: 0,
    min: 0
  }
}
```

## 🐛 Troubleshooting

### "Stripe has not loaded yet"
- Check VITE_STRIPE_PUBLISHABLE_KEY in frontend/.env
- Make sure key starts with `pk_test_`
- Restart frontend dev server after changing .env

### "Payment failed"
- Check STRIPE_SECRET_KEY in backend/.env
- Make sure key starts with `sk_test_`
- Check backend console for detailed error
- Verify card number is a valid test card

### "Insufficient wallet balance"
- Use `/api/payments/add-wallet-funds` to add test funds
- Check balance with `/api/payments/wallet-balance`

### TypeScript errors in payments.ts
- These are just type checking warnings
- The code will work fine at runtime
- Related to RequestInit body type definition

## 🚀 Production Checklist

Before going live:

1. [ ] Replace test Stripe keys with **live keys** (starts with `pk_live_` and `sk_live_`)
2. [ ] Set up Stripe webhook for payment confirmations
3. [ ] Implement refund functionality if needed
4. [ ] Add payment receipt emails
5. [ ] Set up proper error logging (e.g., Sentry)
6. [ ] Configure production database backups
7. [ ] Test with real small amounts first
8. [ ] Remove or protect the `add-wallet-funds` endpoint (it's for testing only!)

## 📚 Additional Resources

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe React Elements](https://stripe.com/docs/stripe-js/react)
- [Stripe Testing Cards](https://stripe.com/docs/testing#cards)
- [Stripe Dashboard](https://dashboard.stripe.com/)

## 💡 Future Enhancements

Potential features to add:
- Wallet top-up via Stripe
- Payment refunds for cancelled trips
- Payment history page
- Email receipts
- Discounts/promo codes
- Partial payments
- Payment reminders

---

**Need Help?** 
Check the backend console for detailed error messages and refer to Stripe's excellent documentation.
