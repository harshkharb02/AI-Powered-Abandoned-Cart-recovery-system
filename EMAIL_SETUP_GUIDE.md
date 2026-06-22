# Email Setup Guide for Forgot Password Functionality

## Issues Found:

1. **Resend OTP**: Fixed - was using wrong email variable
2. **Email Sending**: Needs proper Gmail App Password setup

## Setup Instructions:

### 1. Gmail App Password Setup

1. Go to your Google Account settings
2. Enable 2-Factor Authentication if not already enabled
3. Go to Security → App passwords
4. Generate a new App Password for "Mail"
5. Use this App Password instead of your regular Gmail password

### 2. Environment Variables Setup

Create or update your `.env.local` file:

```bash
# Email Configuration
EMAIL_USER=pubgid9021@gmail.com
EMAIL_PASS=your_app_password_here

# Existing auth variables
AUTH_SECRET=your_auth_secret
GOOGLE_ID=your_google_client_id
GOOGLE_SECRET=your_google_client_secret
```

### 3. Test Email Configuration

The app will now log email transporter status on startup. Look for:

- ✅ "Email transporter is ready" - Success
- ❌ "Email transporter verification failed" - Check your credentials

### 4. API Routes Status

All routes are properly configured:

- ✅ `/api/auth/forgot-password` - Send OTP
- ✅ `/api/auth/resend-otp` - Resend OTP (Fixed)
- ✅ `/api/auth/verify-otp` - Verify OTP
- ✅ `/api/auth/reset-password` - Reset password

## Testing:

1. Start the development server: `npm run dev`
2. Go to `/auth/forgot-password`
3. Enter a valid email address
4. Check your email for the OTP
5. Test the resend functionality

## Troubleshooting:

- If emails aren't sending, check the console logs for email transporter errors
- Make sure you're using an App Password, not your regular Gmail password
- Verify that 2FA is enabled on your Gmail account
