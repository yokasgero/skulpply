# Skulpply on Cloudflare Workers

Skulpply uses Next.js server routes and middleware, so deploy it to Cloudflare Workers with the OpenNext adapter. Do not upload `.next` as a Pages static directory.

## Prerequisites

- Node.js and npm
- A Cloudflare account with Workers enabled
- A Supabase project and DGateway/Brevo credentials for the features you enable

## Local development and preview

Use the normal Next.js development server while developing:

```bash
npm run dev
```

To build and test in the Cloudflare Workers runtime:

```bash
npm run preview:cf
```

## Cloudflare build settings

The Worker configuration is in `wrangler.jsonc`. For a Git-connected Worker build, use:

- **Root directory:** `/`
- **Build command:** `npm run build:cf`
- **Deploy command:** `npx wrangler deploy`

The adapter build creates `.open-next/worker.js` and `.open-next/assets`; Wrangler deploys those using the configuration in `wrangler.jsonc`.

For a local CLI deployment, authenticate with Wrangler and run:

```bash
npm run deploy:cf
```

The default Worker URL is `https://skulpply.<account-subdomain>.workers.dev`. Keep the existing Pages project until the Worker has been deployed and verified. A `pages.dev` address cannot be reassigned to the Worker; attach a domain you own to the Worker if you need a custom URL.

## Environment variables and secrets

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_APP_URL` as build variables so Next.js can include the public configuration in the browser bundle. The anon key is intended for browser use; protect data with Supabase RLS.

Set private credentials as **Worker secrets/runtime variables**, not build variables or source code:

- `SUPABASE_SERVICE_ROLE_KEY`
- `DGATEWAY_BASE_URL`
- `DGATEWAY_API_KEY`
- `DGATEWAY_WEBHOOK_SECRET`
- `BREVO_API_KEY`
- `BREVO_FROM_EMAIL`
- `BREVO_FROM_NAME`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

Use the Cloudflare dashboard's Worker **Settings → Variables and Secrets**, or add secrets with Wrangler, for example:

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put DGATEWAY_API_KEY
npx wrangler secret put DGATEWAY_WEBHOOK_SECRET
```

Do not paste secret values into chat or commit them. If a credential was exposed, rotate it with its provider before putting the replacement into Worker secrets.

After deployment, set `NEXT_PUBLIC_APP_URL` to the Worker URL and update OAuth redirect URLs and the DGateway webhook URL to use that URL. The webhook endpoint is `/api/webhooks/dgateway`.

## Background scraper

The Python scraper is a separate scheduled workload; it is not run inside a user request. Deploy it as its own scheduled service or run it through an external scheduler that calls the authenticated `/api/scraper/ingest` endpoint. Keep its credentials separate from the public frontend.
