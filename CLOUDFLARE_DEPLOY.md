# Skulpply — Cloudflare Pages Deployment Guide

Deploy Skulpply to Cloudflare Pages with full DNS, CDN, WAF, and DDoS protection.

## Prerequisites

- A Cloudflare account (https://dash.cloudflare.com)
- Wrangler CLI installed: `npm install -g wrangler`
- Logged in: `wrangler login`
- Supabase project ready (https://supabase.com)
- DGateway account for payments
- Brevo account for email

## Step 1: Supabase Setup

Run the schema against your Supabase project:

```bash
# In Supabase SQL Editor, paste the contents of:
supabase/schema.sql
```

This creates all tables, RLS policies, and seeds the 10 public universities + PUJAB weighting rules.

Get your credentials from Supabase Project Settings → API:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)

## Step 2: Cloudflare Pages Project

Create the project in Cloudflare Pages:

```bash
# Log in to Cloudflare
wrangler login

# Create Pages project (or create via dashboard first)
npx wrangler pages project create skulpply
```

Or create via the Cloudflare dashboard:
1. Go to Cloudflare Dashboard → Workers & Pages → Create application → Pages
2. Connect your GitHub repository or use manual deploy
3. Project name: `skulpply`

## Step 3: Environment Variables

In Cloudflare Pages dashboard → Your project → Settings → Environment variables, add:

### Production variables

| Variable | Value | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://your-project-ref.supabase.co` | From Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `your-anon-key` | From Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | `your-service-role-key` | Server-side only |
| `DGATEWAY_BASE_URL` | `https://api.dgateway.test` | Sandbox; use live URL in prod |
| `DGATEWAY_API_KEY` | `dgw_test_...` | DGateway API key |
| `DGATEWAY_WEBHOOK_SECRET` | `your-webhook-secret` | For webhook verification |
| `BREVO_API_KEY` | `your-brevo-key` | Brevo SMTP API key |
| `BREVO_FROM_EMAIL` | `noreply@yourdomain.com` | Verified sender |
| `BREVO_FROM_NAME` | `Skulpply` | Sender name |
| `STRIPE_SECRET_KEY` | `sk_test_...` | Via DGateway stripe rail |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | Stripe webhook secret |
| `GOOGLE_CLIENT_ID` | `your-google-client-id` | Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | `your-google-client-secret` | Google Cloud Console |
| `NEXT_PUBLIC_APP_URL` | `https://skulpply.yourdomain.com` | Your Cloudflare Pages URL |

## Step 4: Build and Deploy

### Deploy via CLI

```bash
# Build for Cloudflare
npm run build:cf

# Deploy to Cloudflare Pages
npm run deploy:cf

# Or deploy directly to production
npm run deploy:cf:prod
```

### Deploy via GitHub (recommended)

1. Push code to GitHub
2. In Cloudflare Pages, connect the GitHub repo
3. Set build command: `npm run build:cf`
4. Set build output directory: `.next`
5. Add all environment variables (Step 3)
6. Deploy on every push to main

## Step 5: DGateway Webhook Configuration

In your DGateway dashboard, configure the webhook URL to point to:

```
https://skulpply.yourdomain.com/api/webhooks/dgateway
```

Events to listen for:
- `payment.succeeded` — triggers grade lock + `ug_matching_paid = true`
- `subscription.created` / `subscription.renewed` — Verified Basket access

## Step 6: Custom Domain (Optional)

In Cloudflare Pages dashboard → Your project → Custom domains:
1. Add your domain (e.g., `skulpply.ug` or `skulpply.com`)
2. Follow DNS configuration instructions
3. Cloudflare automatically provisions SSL via Let's Encrypt

## Step 7: Cloudflare Features Enabled

The `wrangler.toml` configures:

- **Node.js compatibility** — `nodejs_compat` flag for Next.js APIs
- **CDN caching** — Automatic global edge caching
- **WAF** — Cloudflare Web Application Firewall
- **DDoS protection** — Layer 3/4 and 7 protection
- **HTTPS** — Automatic SSL/TLS

## Step 8: Python AI Scraper Worker

The scraper (`scripts/scraper_worker.py`) runs as a scheduled background job. On Cloudflare, deploy it as:

### Option A: Cloudflare Workers (scheduled)

```python
# Convert scraper_worker.py to a Cloudflare Worker with cron trigger
# Deploy via: wrangler deploy
```

### Option B: External scheduler

Run on a cron job (VPS, GitHub Actions, etc.) that calls:
```
POST https://skulpply.yourdomain.com/api/scraper/ingest
```

## File Structure for Cloudflare

```
skulpply/
├── wrangler.toml              # Cloudflare Pages config
├── next.config.ts             # Next.js config (output: standalone)
├── package.json               # Deploy scripts added
├── CLOUDFLARE_DEPLOY.md       # This guide
├── supabase/schema.sql        # Database schema + RLS
├── src/
│   ├── app/
│   │   ├── api/               # API routes (converted to Pages Functions)
│   │   ├── ug/                # Uganda interface
│   │   ├── global/            # International interface
│   │   ├── admin/             # Admin interface
│   │   ├── auth/              # Authentication
│   │   └── landing/           # Landing page (Concept A)
│   ├── components/            # React components
│   ├── lib/                   # Supabase, DGateway, auth helpers
│   ├── middleware.ts          # Route protection
│   └── types/                 # TypeScript declarations
└── scripts/
    └── scraper_worker.py      # Python AI scraper
```

## Troubleshooting

| Issue | Solution |
|---|---|
| Build fails on Cloudflare | Ensure `output: "standalone"` in next.config.ts |
| API routes return 404 | Check that `@cloudflare/next-on-pages` is installed |
| Webhook not receiving events | Verify DGateway webhook URL is publicly accessible |
| Supabase connection fails | Check `NEXT_PUBLIC_SUPABASE_URL` and `ANON_KEY` env vars |
| Middleware blocking all routes | Ensure Supabase credentials are set; middleware degrades gracefully without them |

## Rollback

In Cloudflare Pages dashboard → Deployments, you can roll back to any previous deployment with one click.

## Support

- Cloudflare Pages docs: https://developers.cloudflare.com/pages
- Next.js on Cloudflare: https://developers.cloudflare.com/pages/framework-guides/nextjs
- Skulpply spec: `Skulpply_Master_Specification.pdf`
