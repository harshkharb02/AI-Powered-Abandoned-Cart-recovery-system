This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


## Deploying to Vercel (portfolio mode)

1. Import the repository into Vercel and use its Next.js build settings.
2. Configure `MONGODB_URI` (your own MongoDB Atlas database), `AUTH_SECRET` (a random secret generated with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`), and `NEXTAUTH_URL` (your production HTTPS origin, no trailing path).
3. Redeploy. Register with email/password; Google OAuth is only registered when both `GOOGLE_ID` and `GOOGLE_SECRET` are configured. Configure the OAuth redirect URI for your own deployment if enabling Google.
4. The dashboard starts with your own database. A new database is empty; no sample customer data is inserted by this patch.

Optional integrations remain in the app. Groq and OpenAI are initialized lazily; without keys, call analysis uses the existing fallback rather than AI analysis. VAPI, Shopify, Twilio, password-reset email and Razorpay need their respective real credentials to work. Do not use dummy keys for live requests.

### Background processing

On Vercel, persistent `node-cron` scheduling is disabled. The two cron endpoints execute a single scan or processing pass instead. They require a strong `CRON_SECRET` bearer token and `ENABLE_BACKGROUND_JOBS=true`; the call processor also requires `VAPI_API_KEY`. These settings are intentionally off by default. The local `/api/init-queues` endpoint also requires the same secret and opt-in; it is unavailable on Vercel.

Do not enable automated calls in a public portfolio. Only enable production schedules after configuring real integrations, verifying ownership/consent, and testing overlap prevention and retry behavior. No schedule is installed by default; the original seconds-level schedule is not portable to serverless. Configure your scheduler for your hosting plan and send `Authorization: Bearer <CRON_SECRET>` to `/api/cron/cart-scanner` and `/api/cron/call-processor`. On a persistent host use the protected init endpoint instead.

Live test calls on Vercel require `ENABLE_LIVE_CALLS=true` and a logged-in owner of the agent. VAPI webhook POSTs on Vercel require `VAPI_WEBHOOK_SECRET` matching the configured X-Vapi-Secret header (or existing HMAC format). File logging is disabled on Vercel; use deployment logs.

This is a deployment compatibility patch, not a full security audit. Use test data, verify the deployment and keep all secrets in Vercel's environment settings.
