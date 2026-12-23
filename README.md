# Skulpply

## Supabase configuration

For local development, copy `.env.example` to `.env.local` and set the
Supabase project URL and publishable key.

For Cloudflare, configure the production Worker under **Workers & Pages →
Skulpply → Settings → Variables and Secrets**. Add
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` as build
variables as well, because Next.js embeds `NEXT_PUBLIC_*` values into the
browser bundle during the build. Keep privileged values such as
`SUPABASE_SERVICE_ROLE_KEY`, payment credentials, and webhook secrets as
encrypted secrets; never use them as `NEXT_PUBLIC_*` variables.

For the Cloudflare dashboard build, use `npm run build:cf` to generate the
OpenNext Worker bundle, then `npx wrangler deploy` to deploy it. A plain
`npm run build` only creates the standard Next.js build and does not create
the `.open-next/worker.js` entry point Wrangler deploys.

Use the Supabase publishable key for browser access and rely on the enabled
row-level security policies. Do not expose a service-role key in the browser.

## Interface preferences

The light/dark/system appearance choice is available in account settings and
persists locally between visits and to the signed-in profile. The landing
experience respects reduced-motion preferences and uses a CSS globe fallback
on reduced-motion or low-power devices.
