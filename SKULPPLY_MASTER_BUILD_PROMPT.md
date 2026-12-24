# MASTER BUILD PROMPT: SKULPPLY — Full-Stack Web App, UI/UX & 3D Scroll-Driven Landing Page

You are a senior full-stack engineer, UI/UX designer, and creative motion developer. Build **Skulpply**, a production-grade, mobile-first web application (PWA-ready) featuring a **dual-interface Student Course Matching System** (Ugandan + International), an **Anti-Scam Verified Opportunities Basket**, a **Full Admin & Verification Dashboard**, and an **Awwwards-level 3D scroll-scrubbed landing page**.

Follow every specification below strictly. Do not skip tabs, simplify animations into static boxes, or hardcode academic rules or fake statistics.

---

## 1. BRAND, VISUAL SYSTEM & THEME TOKENS

- **Brand Name:** Skulpply
- **Logo Mark:** Geometric ribbon-"S" hexagon combining **Deep Navy (`#0F2A4A`)** and **Verified Emerald (`#10B981`)** with a small **Accent Gold (`#F59E0B`)** four-point sparkle star on the top-right. Provide both Light and Dark mode lockups as an inline crisp SVG component.
- **Typography:** `Inter` (loaded via `next/font/google`) — weights 400, 500, 600, 700, 800. Enable `font-variant-numeric: tabular-nums` on all calculated weights, cut-off points, UGX tuition fees, and KPI counters.
- **Full Light & Dark Mode Support** (persisted per user + instant top-bar theme toggle):
  - **Light Mode:** Background `#F8FAFC`, Card `#FFFFFF`, Border `#D8E2EF`, Text `#1F2937`, Muted `#4B5563`, Primary `#0F2A4A`.
  - **Dark Mode:** Background `#0B1220`, Deep Canvas `#070D19`, Sidebar `#080F1B`, Card `#131F33`, Border `#1F2E47`, Text `#F8FAFC`, Muted `#94A3B8`.
  - **Semantic Colors (Both Modes):** Verified / Eligible / Approve = Emerald `#10B981`; Warning / Pending / Lock / Gold Accent = Amber `#F59E0B`; Error / Reject / Flagged = Rose `#EF4444`.
- **Responsive Design:** Mobile-first (`375px` up to `1440px+`). On mobile, desktop sidebars collapse cleanly into a thumb-friendly bottom navigation bar.

---

## 2. TECH STACK & CORE ARCHITECTURE

- **Frontend:** Next.js (App Router, TypeScript) + Tailwind CSS + Lucide icons + Framer Motion (UI transitions/micro-interactions) + **Lenis** (smooth scroll) + **GSAP (`ScrollTrigger` + `MotionPathPlugin`)** + **React Three Fiber / Three.js** (3D prism globe).
- **Database & Storage:** **Supabase** (PostgreSQL + Row-Level Security + Storage for scraped university PDFs).
- **Edge & Performance:** Configured for **Cloudflare** (CDN caching, WAF, DDoS protection, WebP/AVIF image optimization, strict security headers).
- **Unified Payment Gateway:** **DGateway** (`dgateway.desispay.com`) — ONE single REST API and webhook receiver handling ALL payment rails:
  - `iotec` / `relworx` (Uganda Mobile Money: MTN & Airtel) for **UGX 5,000 one-time** Ugandan course matching unlock.
  - `stripe` card rail (USD, EUR, GBP) via DGateway Subscriptions API for **Verified Opportunities Basket**: **$5/month** or **$50/year** (exclusive of taxes and transaction fees — clearly break down/pass through total at checkout).
  - Build against free `dgw_test_` sandbox keys and test numbers; keep API keys strictly server-side.
- **Email & Auth (BUILT LAST):**
  - **Brevo** for email verification codes, payment receipts, grade-unlock decisions, and suspicious-link alerts.
  - **Google Auth** + **Passkeys (WebAuthn)** + Email/Password.
  - **IMPORTANT BUILD RULE:** Build the **Login & Sign-Up pages LAST**, after all core interfaces work. Until then, render a persistent, pill-shaped **Profile Switcher** (`Uganda Student | International | Admin`) in the top bar for instant navigation and testing. Design every route and Supabase query so removing the switcher at launch immediately hands control to backend Supabase RLS role enforcement (`ug_student`, `intl_student`, `admin`).

---

## 3. LANDING PAGE (`/`) — CONCEPT A: CURVED AURORA LIGHT-PATH 3D GLOBE

Do NOT build a plain, flat, or boxy SaaS background. Build a cinematic, fluid, 60fps scroll-scrubbed experience:

### A. Visual Atmosphere & Hero (`0%–15%`)
- **Background:** Full-bleed midnight-navy base (`#070D19`) with swirling, volumetric **emerald (`#10B981`), teal, deep sapphire (`#0F2A4A`), and subtle warm gold (`#F59E0B`) aurora light ribbons** plus ultra-fine grain texture.
- **Sticky Glassmorphic Top Navbar:** Skulpply logo, anchor links (`Matches`, `Scholarships`, `Universities`, `Pricing`, `Resources`), Light/Dark toggle, `Sign In`, and primary `Get Matched` pill button.
- **Hero Left:** Oversized bold kinetic headline: **`STOP GUESSING. GET MATCHED.`** (gradient accent on *"GET MATCHED."*), concise subtext, and a single glowing emerald pill CTA: **`Know Your Fate →`**. Use truthful launch copy (e.g., *"Built for 64 NCHE-accredited Ugandan universities & global verified opportunities"* — do NOT display fabricated user counts).
- **Hero Right:** Spinning translucent low-poly **3D prism globe** (emerald/gold glass wireframe + inner glow + tilted orbital rings) accompanied by 3 floating frosted-glass ring preview cards:
  1. *Explore Universities* — Top Degrees & Programs across Uganda & beyond
  2. *Scholarships & Funding* — Full Tuition Awards & Merit Grants
  3. *Career & Skill Pathways* — Tech, Healthcare, Business & Global Programs

### B. Exact Scroll Choreography (Bidirectional & Path-Locked)
1. **Inline SVG Aurora Path:** Export the sweeping emerald/teal background aurora ribbon as an inline responsive SVG `<path>` (diagonal `lower-left → center → upper-right` on desktop `>= 1024px`; portrait S-curve `bottom edge → center → upper corner` on mobile `< 1024px`).
2. **Enter (`0% → 15%`):** Hero text fades cleanly as the pinned stage (`pin: true`) locks in. Using **GSAP `MotionPathPlugin` + `ScrollTrigger`**, the small globe (`scale: 0.35`) glides smoothly **directly along that visible aurora light ribbon** into the center foreground (`scale: 1.35`).
3. **Hold, Rotate & Reveal (`15% → 85%`):** Coupled strictly to scroll speed (`scrub: 1` desktop, `scrub: 0.6` mobile) via **Lenis**. The globe fills the viewport focus and spins continuously (`rotateY` + subtle `rotateX` tilt), spotlighting **STRICTLY 1 glowing frosted-glass card at a time — MAX 5 items total** (fade previous card out completely before fading the next in), with a sleek 5-dot progress indicator below:
   - `01 / 05` — **Weight Engine** (Old D1–F9 & New A–E curriculum rules + `+1.5` female bonus)
   - `02 / 05` — **Explore Universities** (10 Public universities first → Private NCHE-accredited)
   - `03 / 05` — **Qualified Matches** (Degree, Diploma, HEC & Certificate + cut-off, tuition & duration)
   - `04 / 05` — **Scholarships & Funding** (Region-locked, official domain verified awards)
   - `05 / 05` — **Career & Boot Camps** (Leadership/subject fellowships, IT boot camps, anti-scam checks)
4. **Exit & Release (`85% → 100%`):** After item `05 / 05`, the globe **retraces that exact same curved aurora light ribbon backward** into the corner/background (`scale: 0.35`, softening opacity) and unpins scroll so the **Pricing & Dual Entry Cards** (`Uganda Students · UGX 5,000 one-time` vs. `International · $5/mo or $50/yr + taxes & fees`) slide cleanly into view.
5. **Reversible:** Scrolling back up reverses the entire path, rotation, and 5-card sequence smoothly.

### C. Mobile & Performance Guardrails
- Use `height: 100svh` on the pinned stage to prevent mobile URL-bar jump glitches.
- Cap WebGL pixel ratio at `Math.min(window.devicePixelRatio, 1.5)` on phones.
- Respect `prefers-reduced-motion` and provide a lightweight static/CSS-rotated glass globe fallback if WebGL fails or the device is low-power.
- Finish below the fold with: **Anti-Scam 4-Layer Verification Strip**, **Transparent Pricing Split**, **FAQ**, and **Footer** (with disclaimers for previous-intake cut-off points and separate functional fees).

---

## 4. COMPLETE PLATFORM, AREA & TAB SPECIFICATIONS

### A. Uganda Student Platform (`/ug`)
- **Top Bar:** Skulpply logo, Profile Switcher (`Uganda Student` active), **Locked Grades** status badge (amber lock icon when locked), global search, Light/Dark toggle, notifications, avatar.
- **Navigation (Desktop Sidebar / Mobile Bottom Nav):**
  1. **`Grade Entry`:**
     - Curriculum toggle: **`Old Curriculum (D1–F9)`** vs. **`New Curriculum (A–E)`** (loads scales dynamically from `weighting_rules` DB table — NEVER hardcoded).
     - Gender toggle: **`Female (+1.5 bonus)`** vs. **`Male`**.
     - O-Level & A-Level subject + grade dropdowns, A-Level sitting year selector.
     - Pre-payment teaser card (via `/api/ug/calculate-preview` — returns counts only, never full lists): *"X programmes matched across Y universities"*.
     - **DGateway Mobile Money Checkout button:** `Pay UGX 5,000 via Mobile Money` (phone number input with `256...` format, pending/polling state, webhook confirmation).
     - **Auto-Lock:** Once paid, grades enter `locked` state immediately.
  2. **`Course Matches` (Default post-payment view):**
     - Glowing summary banner: **Calculated Admission Weight** (showing Essential, Relevant, Desirable/Sub, O-Level, and `+1.5` female bonus breakdown) + UNEB lock status.
     - **Two Primary Tabs (Public FIRST):** **`Public Universities`** (active by default — 10 NCHE-accredited public universities) and **`Private Universities`** (matched with or without weights, requiring ≥ 2 principal passes + relevant subjects).
     - Qualification Filter Pills: **`Degree | Diploma | HEC | Certificate`** — STRICTLY displays ONLY programmes the student actually qualifies for (automatically surfaces Diploma/HEC/Certificate routes if below degree threshold).
     - Course Cards display: University emblem/name, Course title & code, Qualification badge, **Student Weight vs. Previous-Intake Cut-Off progress bar** (public) or **"Eligible by Minimum Entry"** badge (private), **Tuition per semester (UGX)** (noting functional fees separately if applicable), and **Duration (years)**.
     - Visible subtle disclaimer: *"Cut-off points vary annually and reflect the most recent official intake."*
  3. **`Verified Basket`:**
     - Gated by **DGateway Subscription** (`$5/month` or `$50/year` exclusive of taxes & transaction fees via `stripe` card rail; unpaid users see blurred/locked teaser cards — NEVER leak official URLs to unpaid clients).
     - **Strict Region Lock:** Automatically shows **ONLY opportunities open to Ugandan nationals** (no Kenya-only, Nigeria-only, or US-only awards).
     - Open field browsing with tabs: **`All | Scholarships | Fellowships | IT Boot Camps`** + search/deadline/coverage filters.
     - Each Card displays: Official domain (e.g., `.ac.ug`, `.edu`, `.org`), emerald **`Verified`** shield badge, title, provider, coverage (`Full / Partial`), deadline, **`Apply Official Site`** button, and amber **`Report Suspicious Link`** button (opens quick modal → writes to `flagged_links`).
  4. **`Request Edit`:** Form for locked-grade students to request an admin unlock due to a typo/error. Displays live status tracker (`Pending | Approved | Rejected`).
  5. **`Settings & Payments`:** Light/Dark toggle, Brevo email verification status, Google Auth & Passkey management (once auth ships), DGateway UGX 5,000 receipt, and subscription management.

### B. International Student Platform (`/global`)
- **Top Bar:** Skulpply logo, Profile Switcher (`International` active), **`DGateway Pro · $5/mo`** badge, Light/Dark toggle, search, avatar.
- **Navigation Tabs:**
  1. **`Master's Match`:** Clean input bar for Bachelor's degree/field/subjects (e.g., `BSc Physics`) → renders matched Master's disciplines and related fields as interactive cards/pills.
  2. **`Verified Basket`:** Same DGateway-gated (`$5/mo` or `$50/yr` + taxes & fees) basket, **strictly filtered by the user's selected country/region eligibility**, with `All | Scholarships | Fellowships | IT Boot Camps` tabs, `Verified` badge, official domain, deadline, `Apply Official Site`, and `Report Suspicious Link`.
  3. **`Saved`:** Bookmarked Master's fields and verified opportunities sorted by soonest deadline.
  4. **`Subscription & Settings`:** Plan toggle (`Monthly $5` / `Yearly $50` + taxes/fees), country selector, Light/Dark toggle, Passkey/Google Auth settings.

### C. Admin & Verification Platform (`/admin`)
- Distinct deep-navy sidebar (`#080F1B` dark / `#0F2A4A` light) with 8 tabs:
  1. **`Overview`:** 4 KPI cards with sparklines (`Pending University Updates`, `Verified Opportunities`, `Suspicious Link Reports`, `Grade Unlock Requests`), recent activity feed, and AI scraper pipeline health indicator.
  2. **`AI Scraper Queue`:** Table of newly parsed NCHE/university PDFs and HTML fee pages (Makerere, Kyambogo, Muni, UCU, etc.), direct **`View PDF`** source link, extracted JSON diff viewer, and **`Approve | Edit | Reject`** actions (plus `Batch Approve`).
  3. **`Universities & Courses`:** Searchable CRUD table for all 64+ NCHE-accredited institutions (Public/Private tag, district, accreditation status, courses, tuition, functional fees, duration, cut-off history).
  4. **`Opportunities Manager`:** Add, edit, verify, and archive scholarships, fellowships, and IT boot camps; set `eligible_countries[]`; monitor automated broken-link/deadline alerts.
  5. **`Flagged Links`:** Queue of student-submitted suspicious link reports with quick actions: **`Suspend Link`**, **`Mark Safe`**, or **`Ban Domain`**.
  6. **`Grade Unlock Requests`:** Student list showing email, course/grade context, and submitted error reason with **`Approve` (grants 1 edit window)** / **`Reject`** buttons (triggers **Brevo** email notification).
  7. **`Rules Config`:** Editable database tables for **Old (`D1–F9`)** and **New (`A–E`)** O-Level weights, A-Level grade scale (`A=6..F=0`), subject multipliers (`Essential ×3, Relevant ×2, Desirable ×1, Sub=1`), and female bonus (`+1.5`) — zero code deploys needed when MoES publishes 2027/2028 notes.
  8. **`Payments & Audit Log`:** Read-only ledger of all DGateway transactions (`iotec`, `relworx`, `stripe` rails), active subscriptions, and timestamped admin approvals.

---

## 5. SUPABASE SCHEMA, RLS & API CONTRACTS

Create migrations with strict Row-Level Security (RLS) so `ug_student`, `intl_student`, and `admin` are separated entirely on the backend:

- `profiles` (`id`, `email`, `role`, `country_code`, `gender`, `email_verified`, `bachelors_field`, `ug_matching_paid`, `theme_pref`, `created_at`)
- `student_grades` (`id`, `user_id`, `curriculum_type`, `olevel_json`, `alevel_json`, `alevel_year`, `lock_state` [`draft` | `submitted` | `locked` | `unlock_requested` | `admin_unlocked`], `computed_weights_json`, `locked_at`)
- `grade_unlock_requests` (`id`, `grade_id`, `user_id`, `reason`, `status`, `reviewed_by`, `reviewed_at`)
- `weighting_rules` (`id`, `curriculum_type`, `level`, `grade_code`, `weight_value`, `female_bonus`, `effective_year`, `is_active`)
- `universities` (`id`, `nche_code`, `name`, `type` [`public` | `private`], `district`, `accreditation_status`, `official_url`)
- `courses` (`id`, `university_id`, `name`, `code`, `award_level` [`degree` | `diploma` | `hec` | `certificate`], `duration_years`, `tuition_ugx`, `functional_fees_ugx`, `cutoff_govt`, `cutoff_private`, `essential_subjects`, `relevant_subjects`, `intake_year`, `source_pdf_url`, `status`)
- `opportunities` (`id`, `type` [`scholarship` | `fellowship` | `bootcamp`], `title`, `provider`, `official_domain`, `apply_url`, `eligible_countries[]`, `coverage`, `deadline`, `verified_by`, `status`, `last_link_check`)
- `flagged_links` (`id`, `opportunity_id`, `reporter_id`, `reason`, `resolution`, `resolved_by`, `created_at`)
- `payments` (`id`, `user_id`, `provider` [`dgateway`], `rail` [`iotec` | `relworx` | `stripe`], `purpose` [`ug_matching` | `basket_monthly` | `basket_yearly`], `amount`, `currency`, `tax_and_fees`, `external_ref` UNIQUE, `status`, `created_at`)

**Required Backend Endpoints:**
- `POST /api/ug/calculate-preview` (returns teaser counts only before payment)
- `POST /api/webhooks/dgateway` (single unified webhook verifying events, handling UGX 5,000 unlock + grade lock AND `$5/mo · $50/yr` subscriptions)
- `GET /api/opportunities?country=XX&type=...` (server-enforced subscription + country eligibility filter)
- `POST /api/scraper/ingest` (authenticated Python worker route staging parsed PDFs as `pending_review`)
- `POST /api/admin/unlock-requests/[id]` (approves/rejects unlock + sends Brevo notification)

---

## 6. EXECUTION ORDER & QUALITY CHECKLIST

Build in this exact order:
1. **Foundation:** Next.js + Tailwind + theme tokens (Light/Dark) + Skulpply ribbon-S SVG logo + Supabase schema/RLS + temporary top-bar Profile Switcher.
2. **Core Interfaces:** `/ug`, `/global`, and `/admin` with every tab above populated with realistic Ugandan universities (Makerere, Kyambogo, Muni, MUST, Busitema, Gulu, Kabale, Lira, Soroti, Mountains of the Moon, UCU, UMU) and sample opportunities.
3. **DGateway Unified Integration + AI Scraper Contracts:** Checkout UI, polling/webhook handlers, grade-lock state machine, and `/api/scraper/ingest`.
4. **Landing Page (`/`):** Concept A volumetric aurora + exact SVG light-path trace + Lenis/GSAP ScrollTrigger/MotionPathPlugin + 3D prism globe (5 sequential items, reversible, mobile `100svh` portrait S-curve + fallback).
5. **Authentication (LAST):** Wire Email/Password + Brevo verification, Google Auth, and Passkeys (WebAuthn), and gate the Profile Switcher behind dev mode only.

**Verify before finishing:** Zero horizontal overflow on `375px` mobile & `1440px` desktop; smooth bidirectional scroll scrubbing along the aurora light ribbon; strictly 1 card visible at a time in the globe sequence; Public universities listed before Private; unpaid responses never expose restricted URLs; Light and Dark mode contrast passes WCAG AA (`>= 4.5:1`).
