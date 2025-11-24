# Student Email Verification Feature

## Overview
Students must verify their email address after registration before they can log in. This ensures that only valid email addresses are used for student accounts.

## User Flow

### 1. Registration
- Student fills out the signup form at `/signup`
- Enters email (`@student.guc.edu.eg`), password, firstName, lastName, and gucId
- Submits the form

### 2. Account Creation
- Backend creates a student account with `emailVerified: false`
- Generates a JWT token valid for 24 hours containing the user's ID
- Sends verification email to the student's email address
- Returns success message (no auth token)
- Frontend redirects to login page with message: "Registration successful! Please check your email to verify your account."

### 3. Email Verification
- Student receives email with subject "Verify your Event-Horizon account"
- Email contains:
  - Welcome message
  - "Verify Email Address" button
  - Plain text link (for email clients without HTML support)
  - 24-hour expiration notice
- Student clicks the verification link

### 4. Verification Processing
- Link redirects to `/verify-email?token=<jwt_token>`
- Frontend calls `/api/auth/verify-email?token=<jwt_token>`
- Backend:
  - Verifies JWT token
  - Finds user by ID from token
  - Sets `emailVerified: true`
  - Returns success response
- Frontend shows success message with 3-second countdown
- Automatically redirects to `/login` after countdown

### 5. Login
- Student attempts to log in
- Backend checks:
  1. Valid email/password
  2. `emailVerified === true`
  3. Not blocked
- If email not verified, returns 403 error: "Please verify your email before logging in. Check your inbox for the verification link."
- If verified, returns auth token and user can proceed

## Technical Implementation

### Backend Changes

#### 1. `authController.js` - Registration
```javascript
// For students, send verification email and don't return token
if (value.role === 'student') {
  const verificationToken = jwt.sign(
    { id: user._id.toString() },
    process.env.JWT_SECRET || 'dev',
    { expiresIn: '24h' }
  );
  
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const verificationLink = `${frontendUrl}/verify-email?token=${verificationToken}`;
  
  await sendVerificationEmail(user.email, verificationLink);
  
  return res.status(201).json({ 
    message: 'Registration successful! Please check your email to verify your account.',
    requiresVerification: true
  });
}
```

#### 2. `authController.js` - Login
```javascript
// Check if student's email is verified
if (user.role === 'student' && !user.emailVerified) {
  return res.status(403).json({ 
    message: 'Please verify your email before logging in. Check your inbox for the verification link.' 
  });
}
```

#### 3. `authController.js` - Verify Email
Existing `verifyEmail` function handles both:
- SignupRequest verification (staff, professor, TA)
- Direct user verification (students)

#### 4. `mailer.js` - Enhanced Email Template
- HTML email with styled button
- Plain text fallback
- Clear instructions and expiration notice

### Frontend Changes

#### 1. `Signup.tsx`
```typescript
const response = await registerWithoutLogin(payload) as { message?: string; requiresVerification?: boolean }

// Handle student verification response
if (response && response.requiresVerification) {
  navigate('/login', { 
    state: { 
      message: response.message || 'Registration successful! Please check your email to verify your account.'
    } 
  })
  return
}
```

#### 2. `VerifyEmail.tsx`
- Already existed, handles token verification
- Shows loading spinner during verification
- Displays success message with countdown
- Auto-redirects to login after 3 seconds
- Shows error message if verification fails

#### 3. `Login.tsx`
- Already handles state messages from navigation
- Displays success message from signup/verification

## Environment Variables

### Required for Email Sending
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=Event-Horizon <noreply@event-horizon.com>
FRONTEND_URL=http://localhost:5173
JWT_SECRET=your-secret-key
```

### Gmail Setup (for development)
1. Enable 2-factor authentication on Gmail
2. Generate App Password: Google Account → Security → 2-Step Verification → App passwords
3. Use the 16-character app password as `SMTP_PASS`

## Database Schema

### User Model (Student)
```javascript
{
  role: 'student',
  email: String,
  passwordHash: String,
  emailVerified: Boolean, // default: false
  firstName: String,
  lastName: String,
  gucId: String,
  status: String, // default: 'active'
  // ... timestamps
}
```

## Security Considerations

1. **Token Expiration**: Verification tokens expire after 24 hours
2. **JWT Secret**: Uses same secret as auth tokens, ensure it's strong
3. **Rate Limiting**: Consider adding rate limiting to prevent spam registrations
4. **Email Validation**: Server-side validation ensures `@student.guc.edu.eg` domain
5. **Password Hashing**: Passwords hashed with bcrypt before storage

## Testing

### Manual Testing Steps
1. **Registration**:
   - Go to `/signup`
   - Select "Student" role
   - Fill in valid student email (`test@student.guc.edu.eg`)
   - Submit form
   - Verify redirect to login with success message

2. **Email Reception**:
   - Check email inbox
   - Verify email received with correct subject
   - Verify link is present and properly formatted

3. **Verification**:
   - Click verification link
   - Verify redirect to `/verify-email?token=...`
   - Verify success message appears
   - Verify countdown and auto-redirect to login

4. **Login Before Verification** (negative test):
   - Create account but don't verify
   - Attempt to log in
   - Verify error message: "Please verify your email before logging in..."

5. **Login After Verification**:
   - Complete verification
   - Log in with credentials
   - Verify successful login and redirect to dashboard

### Edge Cases to Test
- Expired token (after 24 hours)
- Invalid token format
- Already verified account
- Non-existent user
- Blocked user trying to verify
- SMTP not configured (should log link to console)

## Troubleshooting

### Email Not Received
1. Check spam/junk folder
2. Verify SMTP credentials in `.env`
3. Check backend console for errors
4. If SMTP not configured, verification link is logged to console

### Verification Link Not Working
1. Check token hasn't expired (24h limit)
2. Verify JWT_SECRET matches between registration and verification
3. Check browser console for errors
4. Verify `/verify-email` route is registered in frontend

### Login Still Failing After Verification
1. Check database: `db.users.findOne({ email: 'test@student.guc.edu.eg' })`
2. Verify `emailVerified: true` in database
3. Check for typos in email/password
4. Verify user is not blocked

## Future Enhancements

1. **Resend Verification Email**: Add button to resend if email not received
2. **Email Template Customization**: Make email template configurable
3. **Multi-language Support**: Send emails in user's preferred language
4. **Verification Reminder**: Send reminder after 24 hours if not verified
5. **Admin Override**: Allow admins to manually verify accounts
6. **Audit Logging**: Log all verification attempts for security

## Related Files

### Backend
- `backend/src/controllers/authController.js` - Registration, login, verification logic
- `backend/src/utils/mailer.js` - Email sending functionality
- `backend/src/models/User.js` - User schema with emailVerified field
- `backend/src/routes/auth.js` - Auth routes

### Frontend
- `frontend/src/pages/Signup/Signup.tsx` - Registration form
- `frontend/src/pages/Login/Login.tsx` - Login form with verification checks
- `frontend/src/pages/VerifyEmail/VerifyEmail.tsx` - Verification handler
- `frontend/src/api/auth.ts` - API client functions
- `frontend/src/routes/index.tsx` - Route definitions
