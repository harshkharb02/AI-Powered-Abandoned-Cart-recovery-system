# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache python3 make g++ libc6-compat

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Accept build-time public key for Razorpay (client-side)
ARG NEXT_PUBLIC_RAZORPAY_KEY_ID

# Set environment variables for build (use dummy values for missing ones)
ENV NODE_ENV=production
ENV GROQ_API_KEY=dummy_key_for_build
ENV OPENAI_API_KEY=dummy_key_for_build
ENV MONGODB_URI=dummy_uri_for_build
ENV NEXTAUTH_URL=https://app.skiddlyai.com
ENV NEXTAUTH_SECRET=dummy_secret_for_build
ENV VAPI_API_KEY=dummy_key_for_build
ENV VAPI_WEBHOOK_SECRET=dummy_secret_for_build
ENV VAPI_WEBHOOK_URL=https://app.skiddlyai.com/api/vapi/webhooks
ENV SHOPIFY_API_KEY=dummy_key_for_build
ENV SHOPIFY_API_SECRET=dummy_secret_for_build
ENV SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders,read_customers,write_customers,read_price_rules,read_discounts
ENV SHOPIFY_REDIRECT_URI=https://app.skiddlyai.com/api/shopify/callback
ENV SHOPIFY_VERSION=2025-07
ENV TWILIO_SID=dummy_sid_for_build
ENV TWILIO_TOKEN=dummy_token_for_build
ENV TWILIO_AUTH_TOKEN=dummy_token_for_build
ENV GOOGLE_ID=dummy_id_for_build
ENV GOOGLE_SECRET=dummy_secret_for_build
ENV GOOGLE_PLACES_API_KEY=dummy_key_for_build
ENV SENTRY_DSN=dummy_dsn_for_build
ENV WEBHOOK_URL=https://app.skiddlyai.com
ENV NEXT_PUBLIC_RAZORPAY_KEY_ID=${NEXT_PUBLIC_RAZORPAY_KEY_ID}

# Disable Next.js telemetry
ENV NEXT_TELEMETRY_DISABLED 1

# Build the application

# Build the application with increased memory
RUN NODE_OPTIONS=--max-old-space-size=4096 npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Install production dependencies
RUN apk add --no-cache python3 make g++ libc6-compat curl

# Create app user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy built files from builder stage
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public


RUN npm rebuild bcrypt --build-from-source || true

# Create logs directory and set correct permissions
RUN mkdir -p /app/logs && chown -R nextjs:nodejs /app
USER nextjs

# Expose the port the app runs on
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NEXT_TELEMETRY_DISABLED=1

# Start the application
CMD ["node", "server.js"]
