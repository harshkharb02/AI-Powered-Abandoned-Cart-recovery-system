# Shopify App Deployment Guide

## Quick Deployment Commands

### 1. Login to Shopify

```bash
shopify auth login
```

### 2. Link Your App (if not already linked)

```bash
shopify app link
```

### 3. Deploy Your App

```bash
shopify app deploy
```

## Before Deploying

Make sure your `shopify.app.toml` has the correct production URLs:

- `application_url`: Your production app URL (e.g., `https://app.skiddlyai.com`)
- `redirect_urls`: Your production callback URL (e.g., `https://app.skiddlyai.com/api/shopify/callback`)

**Note:** Do NOT use ngrok or localhost URLs in production!

## Verify Deployment

Check your app status:

```bash
shopify app info
```

List deployed versions:

```bash
shopify app versions
```

## Troubleshooting

If deployment fails:

1. Verify you're logged in: `shopify auth login`
2. Check app is linked: `shopify app info`
3. Verify `shopify.app.toml` syntax is correct
4. Ensure production URLs are accessible and use HTTPS

## Additional Commands

- **Build app**: `shopify app build`
- **View logs**: `shopify app logs`
- **Release version**: `shopify app release`
