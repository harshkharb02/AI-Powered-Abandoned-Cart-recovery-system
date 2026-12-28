# Skiddly · AI cart recovery for Shopify

[Try the guest dashboard](https://skiddly-harsh.vercel.app/demo) · [Open the app](https://skiddly-harsh.vercel.app) · [Sign in](https://skiddly-harsh.vercel.app/auth)

Skiddly brings abandoned checkouts, outbound voice calls and recovery reporting into one Next.js application.

## Try a recovery in under a minute

1. Choose Aditi’s sneakers and simulate the call. Watch recovered revenue change as the shopper accepts express delivery.
2. Try Meera’s shirt for a declined order. Calls increase while revenue stays the same.
3. Review the transcripts, filter the queue, export a CSV or switch between 7 and 30 days. Reset to start over.

The guest dashboard runs in browser memory. Carts, historical counts, conversations and sentiment labels are fictional. No customer is contacted. No real orders, user accounts or payments are created.

## Architecture

```mermaid
flowchart TD
  Web[Next.js App Router] --> Demo[Guest dashboard]
  Demo --> Local[In-memory sample carts]
  Web --> Login[Auth.js credentials]
  Login --> Dashboard[Merchant dashboard]
  Dashboard --> API[Route handlers]
  API --> DB[(MongoDB)]
  API --> Shopify[Shopify integration]
  API --> Voice[Vapi and call analysis]
```

React 19 · Next.js 15 · Tailwind CSS · Recharts · Auth.js · Mongoose

### Agent configuration

![Agent management screen from the application](public/screenshot.png)

## Run locally

Use Node.js 22 or 24. Install with `npm install --legacy-peer-deps --no-save next@15 react@19 react-dom@19` to match the deployment. Put the following in an untracked `.env.local`.

| Variable | Purpose |
| --- | --- |
| AUTH_SECRET | Random session secret. Generate locally with `openssl rand -base64 32`. |
| MONGODB_URI | Atlas connection string including the application database name. Required for real accounts and saved data. |

Run `npm run dev` and open http://localhost:3000. Run `npm run build` for a production build. Never commit credentials or expose them through NEXT_PUBLIC variables.

## Deployment and integrations

Use the repository root, Next.js preset and production variables in Vercel. The full application branch is `deploy/full-next-app`. Check the target branch before deploying. A deployment of the old main branch can replace the full app.

Google sign-in appears when both GOOGLE_ID and GOOGLE_SECRET are set. Shopify, Vapi, Twilio, Razorpay, email and AI analysis require their own service configuration. Live calls and background jobs are separate from the guest simulation. Keep background processing disabled unless authorized and configured. Vercel needs a scheduler for one-shot jobs.

For persistent access use a dedicated database and a user limited to that database. Prefer restricted network access. A temporary Atlas IP rule expires automatically.

## Tests

```sh
node --experimental-vm-modules --test scripts/test-vercel-compat.mjs scripts/recovery.test.mjs
```
