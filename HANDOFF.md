# Skulpply — Technical & Design Handoff Document

**Production URL:** `https://skulpply.geroyokas.workers.dev`  
**Specification Reference:** `Skulpply_Master_Specification.pdf`  
**Last Updated:** December 29, 2026

---

## 1. Platform Overview & Brand Identity

**Skulpply** is a single-platform, dual-interface education technology web application (PWA-ready) built to solve two core student problems:
1. **Ugandan University Course Matching (`/ug`):** Eliminates guesswork by calculating official PUJAB weights (with Old `D1–F9` and New `A–E` curriculum support + `+1.5` female affirmative bonus), ranking **Public Universities first** and **Private Universities second**, and enforcing a payment-backed grade-lock state machine.
2. **International Master's Matching & Anti-Scam Verified Opportunities Basket (`/global`):** Matches Bachelor's fields to Master's pathways and provides a region-locked, admin-verified basket of scholarships, fellowships, and IT boot camps with broken-link and suspicious-link reporting.

### Brand Tokens & Assets
| Token / Asset | Value / Location | Purpose |
| :--- | :--- | :--- |
| **Deep Navy** | `#0F2A4A` | Primary brand navy, headers, dark-mode surfaces |
| **Verified Emerald** | `#10B981` | Primary CTA, verified badges, active indicators |
| **Accent Gold** | `#F59E0B` | Sparkle accent, warning/pending indicators |
| **Light Canvas** | `#F8FAFC` | Light-mode background |
| **Dark Canvas** | `#0B1220` / `#070D19` | Dark-mode background & hero gradients |
| **Brand Mark** | `src/components/SkulpplyLogo.tsx` | Geometric ribbon-"S" hexagon + 4-point gold star |
| **Public Icons & OG** | `public/logo.svg`, `public/icon-512.png`, `public/apple-touch-icon.png`, `public/og-image.png`, `src/app/icon.svg` | Browser favicons, PWA icons, Apple Touch icon, Open Graph (`1200×630`) |
| **SEO / Discovery** | `src/app/layout.tsx`, `src/app/manifest.ts`, `src/app/robots.ts`, `src/app/sitemap.ts` | Root metadata, `Organization`/`WebSite` JSON-LD, PWA manifest, robots & sitemap |

---

## 2. Tech Stack & Deployment Architecture

- **Framework:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5`
- **Styling & Motion:** Tailwind CSS `4.3.3`, custom CSS keyframe transitions (`src/app/globals.css`), Lenis, GSAP (`ScrollTrigger`, `MotionPathPlugin`), React Three Fiber / Three.js (landing page 3D prism globe)
- **Database & Auth:** Supabase (PostgreSQL, Row-Level Security, Auth with Email/Password, Google OAuth, and WebAuthn Passkeys)
- **Email & Verification Queue:** Brevo transactional SMTP API (`/v3/smtp/email`) with automatic rate-limit detection and next-day 24-hour link queueing
- **Payments:** DGateway unified API & HMAC-SHA256 webhook (`iotec`, `relworx` Mobile Money rails for Uganda; `stripe` rail for international subscriptions)
- **Hosting / Edge:** Cloudflare Workers via `@opennextjs/cloudflare` (`1.21.2`) and `wrangler` (`4.177.0`) configured in `wrangler.jsonc` (`"keep_vars": true` to preserve Dashboard runtime variables across deploys)

---

## 3. Application Directory & Route Map

### Frontend Pages (`src/app/`)
| Route | Access | Description |
| :--- | :--- | :--- |
| `/` (`src/app/page.tsx`) | Public | Landing page with 3D Prism Globe, aurora backdrop, curriculum & pricing tabs |
| `/landing` | Public | Dedicated landing route |
| `/auth/sign-in` | Public | Sign In (Email/Password, Google OAuth, WebAuthn Passkey, Forgot Password, OTP trigger) |
| `/auth/sign-up` | Public | Create Student Account (Country-first phone validation, Education Type, OTP / Brevo queue) |
| `/auth/callback` | Public | Handles PKCE/OAuth `?code=...` and email `?token_hash=...&type=...` links (signup, recovery, magiclink, email_change) |
| `/auth/verify-link` | Public | Verifies 24-hour queued Brevo links (`?token=...`) |
| `/auth/reset-password` | Authenticated (Recovery) | Password update form after clicking a recovery email link |
| `/ug` & `/ug/grade-entry` | `ug_student` / `admin` | Redirects to `/ug/course-matches` |
| `/ug/course-matches` | `ug_student` / `admin` | Default UG dashboard: weight banner, Public/Private tabs, award pills, Course Details modal |
| `/ug/verified-basket` | `ug_student` / `admin` | UG-filtered Verified Opportunities Basket (`OpportunityBrowser`) |
| `/ug/request-edit` | `ug_student` / `admin` | Grade unlock request form + live status tracker |
| `/ug/settings` | `ug_student` / `admin` | Profile settings, theme, Passkey manager, payment receipts |
| `/global` | `intl_student` / `admin` | Bachelor's-to-Master's matcher (`GlobalMatcher`) with quick-pick degree chips |
| `/global/verified-basket` | `intl_student` / `admin` | Region-locked Verified Opportunities Basket (`$5/mo` or `$50/yr` DGateway Stripe rail) |
| `/global/saved` | `intl_student` / `admin` | Bookmarked Master's pathways & opportunities (`SavedItems`) |
| `/global/subscription` | `intl_student` / `admin` | Subscription billing & profile settings |
| `/admin` | `admin` only | Operations KPIs, AI Scraper Queue + Preview modal, Universities & Courses, Opportunities Manager, Flagged Links, Unlock Requests, Rules Config, Nationalities Manager, Payment Ledger |

### API Routes (`src/app/api/`)
- **Auth & Verification:**
  - `POST /api/auth/sign-up` — Creates unconfirmed Supabase user via Admin API, validates national phone digits against `public.nationalities`, upserts `profiles`, and allows resuming incomplete unverified sign-ups.
  - `POST /api/auth/send-otp` — Generates 6-digit OTP in `email_verifications` and sends via Brevo. On Brevo rate/daily limit (`429`/`402`/quota errors or `BREVO_FORCE_LIMIT=true`), calls `queueUserForNextDayVerification()`.
  - `POST /api/auth/verify-otp` — Validates 6-digit OTP, marks `profiles.email_verified = true`, `verification_status = 'verified'`, and closes queued entries.
  - `POST /api/auth/verify-link` — Validates 24-hour queued token from `verification_queue`, enforces `link_expires_at`, and verifies the user.
  - `POST /api/auth/passkey/register/options` & `.../verify` — WebAuthn passkey registration.
  - `POST /api/auth/passkey/authenticate/options` & `.../verify` — WebAuthn passkey sign-in.
- **Brevo:**
  - `POST /api/brevo/send-verification` — General transactional email endpoint (verification, unlock decisions, receipts, scam alerts).
  - `POST /api/brevo/process-queue` — Protected by `Authorization: Bearer <CRON_SECRET>` or `requireAdmin()`. Expires past-24h links and dispatches due `verification_queue` emails with `link_expires_at = sent_at + 24h`.
- **Uganda Student (`/api/ug/*`):**
  - `GET/POST /api/ug/grades` — Loads/saves student grades (`draft` / `admin_unlocked` guard enforced at DB & API levels).
  - `POST /api/ug/calculate-preview` — Computes teaser match counts and PUJAB weight breakdown before payment.
  - `GET /api/ug/matches` — Returns Public-first, Private-second qualifying course matches.
  - `GET/POST /api/ug/grades/unlock-request` — Submits and lists grade unlock requests.
- **Global, Opportunities & Payments:**
  - `GET /api/nationalities` — Active countries, dial codes, and phone digit rules.
  - `GET/PATCH /api/profile` — Reads/updates user profile (`bachelors_field`, `gender`, `theme_pref`, etc.).
  - `GET /api/opportunities` & `POST /api/opportunities/[id]/report` — Region-filtered opportunities and suspicious-link reporting.
  - `GET/POST/DELETE /api/saved` — Saved Master's fields and opportunities.
  - `POST /api/payments/checkout` — Initiates DGateway checkout (`ug_matching`, `basket_monthly`, `basket_yearly`).
  - `POST /api/webhooks/dgateway` — Verifies HMAC-SHA256 signature (`src/lib/dgateway.ts`), unlocks entitlements, and locks UG grades (`locked`).
  - `POST /api/scraper/ingest` — Staged ingestion endpoint for the Python scraper worker.
- **Admin (`/api/admin/*`):**
  - `GET /api/admin/overview`, `GET /api/admin/workspace`, `PATCH /api/admin/rules`, `PATCH /api/admin/opportunities/[id]`, `PATCH /api/admin/flagged-links/[id]`, `PATCH /api/admin/unlock-requests/[id]`, `POST/PATCH /api/admin/nationalities`.

---

## 4. Key Code Logic

### A. Auth, Role Separation & Mandatory Grade Entry
- **Server Guards (`src/lib/require-role.ts`):**
  - `requireRole(requiredRole)` checks Supabase Auth session and `profiles` (`role`, `email_verified`, `verification_status`).
  - Access is granted when `email_verified === true` **or** `verification_status === 'queued_grace'`.
  - `admin` users can preview `/ug/*` and `/global/*` workspaces; non-admins are redirected to their role's default dashboard (`/ug/course-matches` or `/global`).
- **Top Navigation (`src/components/auth/ProfileMenu.tsx`):**
  - The top profile preview switcher (`Admin` | `Uganda Student` | `International`) renders **exclusively** when `role === "admin"`.
- **Mandatory UG Grade Entry Popup (`src/components/ug/UgShell.tsx` + `src/components/ug/GradeEntryForm.tsx`):**
  - The standalone `Grade Entry` sidebar tab was removed (`/ug/grade-entry` redirects to `/ug/course-matches`).
  - On mount in `UgShell.tsx`, `ug_student` accounts without saved O-Level/A-Level grades automatically trigger a **non-dismissible centered onboarding modal** (`role="dialog"`).
  - Saving grades calls `onCompleted()`, closes the modal, and dispatches `skulpply:grades-updated` so `CourseMatchesPage` immediately re-fetches `/api/ug/matches`.
  - Draft/unlocked users can reopen the modal anytime via **Update Grades** in the sidebar or **Edit Grades** / **Review grades** in Course Matches.

### B. Brevo Rate-Limit Queueing & Grace Login (`src/lib/brevo-verification.ts`)
1. When a user signs up or requests OTP verification via `/api/auth/send-otp`, `sendBrevoEmail()` sends the 6-digit code via Brevo.
2. If Brevo returns a rate/quota limit (`429`, `402`, or quota/limit error text, or `BREVO_FORCE_LIMIT=true`), `queueUserForNextDayVerification()` runs instead of returning an error:
   - Inserts a unique URL-safe token into `public.verification_queue` with `status = 'queued'` and `scheduled_for` set to the next UTC day (`06:00 UTC`).
   - Updates `profiles.verification_status = 'queued_grace'` and confirms `auth.users` (`email_confirm: true`), plus generates a fallback `magiclink` `token_hash`.
   - Returns `{ ok: true, sent_via: "queued_grace", link_valid_hours: 24, auto_login_token_hash, redirect_to, message }`.
3. `SignInForm.tsx` transitions through `MorphingPinwheelLoader` (rotating Skulpply logo medallion with dual orbital rings) into `VerifiedBadge` (`"You're signed in"` + next-day 24-hour link notice), establishes the Supabase session in parallel, and routes the user to their dashboard.
4. When `/api/brevo/process-queue` runs the next day, each sent email receives `link_expires_at = sent_at + 24 hours`, verified at `/auth/verify-link?token=...`.

---

## 5. UI/UX, Animations & Orientation Optimization

- **Core Animations (`src/app/globals.css`):**
  - `page-enter` (`.page-transition`), `modal-enter` (`.modal-transition`), `pinwheel-spin` (`MorphingPinwheelLoader`), `check-draw` (`VerifiedBadge`), `otp-box-in`, `reel-digit-in`, `status-enter`, `wave-drift`, and `prefers-reduced-motion` support.
- **Centered Modals & Multi-Orientation Support:**
  - All dialogs (`UgShell.tsx`, `PasskeyReminderModal.tsx`, `CourseMatchesPage` details modal, `AdminPage` scraper preview modal) use `fixed inset-0 flex items-center justify-center overflow-y-auto` with `my-auto` and `max-h-[calc(100dvh-2rem)] flex flex-col` + internal `overflow-y-auto` body so they remain centered vertically and horizontally across desktop, mobile portrait (`375×812`), and mobile landscape (`844×390`).
  - `html, body` use `overflow-x: clip` and `@media (orientation: landscape) and (max-height: 540px)` compacts `.mobile-bottom-nav` and `.landscape-modal-body`.
  - Admin tables in `src/app/admin/page.tsx` use responsive column visibility (`hidden sm:table-cell`, `hidden md:table-cell`) and `break-all` filenames so action buttons never clip on narrow viewports.

---

## 6. Database Schema & Migrations (`supabase/migrations/`)

Core tables defined in `supabase/schema.sql` and incremental migrations:
- `public.profiles` — User role (`ug_student`, `intl_student`, `admin`), `country_code`, `phone`, `education_type`, `email_verified`, `verification_status` (`pending` | `queued_grace` | `verified` | `expired`), `verification_queued_at`, `ug_matching_paid`, `bachelors_field`, `theme_pref`.
- `public.student_grades` — `curriculum_type` (`old` | `new`), `olevel_json`, `alevel_json`, `subsidiary_json`, `alevel_year`, `lock_state` (`draft` | `submitted` | `locked` | `unlock_requested` | `admin_unlocked`), `computed_weights_json`.
- `public.grade_unlock_requests` — Student edit unlock requests and admin review decisions.
- `public.weighting_rules` — Configurable Old (`D1–F9`) and New (`A–E`) O-Level/A-Level/Subsidiary weights and female bonus.
- `public.universities` & `public.courses` — NCHE-accredited public/private institutions, tuition, functional fees, cut-offs, and essential/relevant subjects.
- `public.opportunities`, `public.flagged_links`, `public.saved_items` — Anti-scam verified basket, region eligibility, user reports, and bookmarks.
- `public.nationalities` — Admin-managed countries, dial codes, and phone digit validation rules.
- `public.email_verifications` & `public.verification_queue` — 6-digit OTPs and next-day 24-hour verification link queue (service-role only).
- `public.passkeys` & `public.passkey_challenges` — WebAuthn credentials and challenges.

---

## 7. Environment Variables, Testing & Deployment

### Environment Variables
- **Public Build & Runtime (`Type = Variable` in Cloudflare Builds & Runtime, plus `.env.production` for public client keys):**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `NEXT_PUBLIC_APP_URL` (`https://skulpply.geroyokas.workers.dev`)
- **Runtime Variables (`Type = Variable` in Cloudflare Runtime):**
  - `BREVO_FROM_EMAIL`, `BREVO_FROM_NAME`, `DGATEWAY_BASE_URL`
- **Runtime Secrets (`Type = Secret` in Cloudflare Runtime):**
  - `SUPABASE_SERVICE_ROLE_KEY`, `BREVO_API_KEY`, `DGATEWAY_WEBHOOK_SECRET`, `DGATEWAY_API_KEY` (when enabling live checkout), `CRON_SECRET` (optional for external cron calling `/api/brevo/process-queue`)

### Commands & Verification
```bash
npm run dev          # Local Next.js dev server
npm test             # Node unit tests (tests/*.test.mjs — 15/15 passing)
npx tsc --noEmit     # TypeScript check
npm run lint         # ESLint
npm run build:cf     # Build OpenNext Cloudflare Worker bundle
npm run deploy:cf    # Deploy to Cloudflare Workers
```
