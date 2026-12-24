import AuroraBackdrop from "@/components/landing/AuroraBackdrop";
import GlobeMotion from "@/components/landing/GlobeMotion";
import SkulpplyLogo from "@/components/SkulpplyLogo";
import Link from "next/link";

/**
 * Skulpply Landing Page — Real editorial product landing page.
 *
 * 1. Concept A Volumetric Aurora + 60fps 3D Earth Prism Globe scroll showcase
 * 2. Official NCHE Registry Trust Strip
 * 3. How Skulpply Works (3-step flow)
 * 4. Dual Interface Showcase (Uganda /ug vs. International /global)
 * 5. Anti-Scam 4-Layer Verification Guarantee
 * 6. FAQ Accordion
 * 7. Final CTA & Footer with official disclaimers
 */

const REGISTRY_STATS = [
  { value: "64", label: "NCHE-accredited universities" },
  { value: "10", label: "Public PUJAB universities" },
  { value: "170", label: "Total accredited institutions" },
  { value: "4-Layer", label: "Anti-scam verification standard" },
] as const;

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Enter Your Official Results",
    desc: "Choose Old (D1–F9) or New (A–E) O-Level curriculum, add your A-Level grades and sitting year, or enter your Bachelor's field for Master's pathways.",
  },
  {
    step: "02",
    title: "Instant Weighted Matching",
    desc: "Our PUJAB weighting engine applies official Essential (×3), Relevant (×2), Desirable (×1), Subsidiary (+1.0), and +1.5 female bonus rules from editable DB config.",
  },
  {
    step: "03",
    title: "Apply via Verified Sources",
    desc: "Review qualifying Degree, Diploma, HEC, and Certificate programmes ranked Public-first, alongside region-locked scholarships and fellowships with official links.",
  },
] as const;

const ANTI_SCAM_LAYERS = [
  {
    step: "01",
    title: "Official Domain Validation",
    detail: "Only verified institutional domains (.ac.ug, .edu, .org, and official government portals) pass intake.",
  },
  {
    step: "02",
    title: "Manual Admin Review",
    detail: "Every AI-extracted university PDF and scholarship call is staged as Pending Review until an admin approves it.",
  },
  {
    step: "03",
    title: "Automated Link & Expiry Checks",
    detail: "Our freshness worker continuously checks for HTTP 404s, SSL errors, redirects, and passed deadlines.",
  },
  {
    step: "04",
    title: "Report Suspicious Link",
    detail: "Every opportunity card includes a one-click Report button for immediate admin suspension or domain ban.",
  },
] as const;

const FAQS = [
  {
    q: "How does the Ugandan PUJAB weight calculator work?",
    a: "Skulpply follows the MoES 2026/2027 admissions formula: A-Level principal grades (A=6..F=0) weighted by Essential (×3), Relevant (×2), and Desirable (×1), plus Subsidiary passes (+1.0), Old O-Level grades (0.3/0.2/0.1/0.0), and the +1.5 female affirmative bonus.",
  },
  {
    q: "How are New Lower Secondary Curriculum (A–E) grades handled?",
    a: "All grading scales and weight factors live in editable Supabase config tables (Admin → Rules Config), so official 2027/2028 MoES A–E conversions go live with zero code deploys.",
  },
  {
    q: "Why are Public Universities shown before Private Universities?",
    a: "To eliminate guesswork during admissions, Skulpply ranks the 10 public PUJAB universities first (comparing your calculated weight against the most recent official cut-off), followed by accredited private universities matched by minimum entry requirements.",
  },
  {
    q: "How does Skulpply protect students from fake scholarship links?",
    a: "Every scholarship, fellowship, and IT boot camp must pass official-domain validation, manual admin review, automated broken-link/deadline expiry checks, and continuous student reporting before staying visible.",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-background text-foreground">
      {/* Volumetric aurora backdrop behind the 3D globe showcase */}
      <AuroraBackdrop />

      {/* 60fps 3D Earth Prism Globe Scroll Showcase */}
      <GlobeMotion />

      {/* Official NCHE Registry Trust Strip */}
      <section className="relative z-20 border-y border-white/10 bg-[#070D19] px-5 py-12 text-white sm:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 lg:grid-cols-4">
          {REGISTRY_STATS.map((stat) => (
            <div key={stat.label} className="border-l border-emerald/40 pl-4">
              <p className="text-3xl font-extrabold tabular-nums tracking-tight text-white sm:text-4xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How Skulpply Works */}
      <section id="how-it-works" className="relative z-20 scroll-mt-16 border-b border-border bg-background px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-deep-navy sm:text-4xl">
              From exam results to verified admissions in three clear steps
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
              Built to remove guesswork for Ugandan and international students using grounded, auditable institutional rules.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <article
                key={item.step}
                className="card-lift relative rounded-3xl border border-border bg-card p-7 shadow-sm"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald/10 font-mono text-sm font-bold text-emerald">
                  {item.step}
                </span>
                <h3 className="mt-5 text-lg font-bold text-deep-navy">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-muted-foreground">
                  {item.desc}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Dual Interface Showcase */}
      <section className="relative z-20 border-b border-border bg-card px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald">
              Dual-Interface Platform
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-deep-navy sm:text-4xl">
              One platform built for two distinct student journeys
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {/* Uganda Interface */}
            <article className="card-lift flex flex-col justify-between rounded-3xl border border-border bg-background p-7 sm:p-9">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald/10 text-base font-extrabold text-emerald">
                    UG
                  </span>
                  <span className="rounded-full border border-emerald/25 bg-emerald/5 px-3 py-1 text-[11px] font-semibold text-emerald">
                    Uganda · 2026/2027 Intake
                  </span>
                </div>
                <h3 className="mt-6 text-2xl font-bold text-deep-navy">
                  Uganda Course Matching
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Designed strictly for students with official O-Level and A-Level results. Compare your exact PUJAB weight against public cut-offs first, then private NCHE institutions.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-foreground">
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                    Old (D1–F9) &amp; New (A–E) curriculum toggles
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                    Degree, Diploma, HEC &amp; Certificate qualification-only filters
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                    Transparent tuition per semester &amp; separate functional fees
                  </li>
                </ul>
              </div>
              <Link
                href="/ug/grade-entry"
                className="interactive-press mt-8 inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full bg-deep-navy px-6 text-sm font-bold text-white hover:bg-deep-navy/90"
              >
                Open Uganda Workspace <span aria-hidden="true">→</span>
              </Link>
            </article>

            {/* International Interface */}
            <article className="card-lift flex flex-col justify-between rounded-3xl border border-[#1E344F] bg-[#0B1727] p-7 text-white sm:p-9">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border border-emerald-300/25 bg-emerald-300/10 text-base font-extrabold text-emerald-200">
                    GL
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300">
                    Global · Region-Locked
                  </span>
                </div>
                <h3 className="mt-6 text-2xl font-bold text-white">
                  International &amp; Verified Basket
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  Match your Bachelor&apos;s degree to relevant Master&apos;s disciplines and browse scholarships, leadership fellowships, and IT boot camps strictly filtered to your country.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-200">
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    Bachelor&apos;s-to-Master&apos;s field discovery &amp; bookmarks
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    Scholarships, Fellowships &amp; IT Boot Camps
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                    Upcoming deadline tracking &amp; official apply links
                  </li>
                </ul>
              </div>
              <Link
                href="/global"
                className="interactive-press mt-8 inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full bg-emerald px-6 text-sm font-bold text-[#0F2A4A] hover:bg-emerald/90"
              >
                Open International Workspace <span aria-hidden="true">→</span>
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* Anti-Scam 4-Layer Verification Strip */}
      <section className="relative z-20 border-b border-border bg-background px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald/25 bg-emerald/10 px-3 py-1 text-xs font-bold text-emerald">
                <span className="h-2 w-2 rounded-full bg-emerald" />
                Anti-Scam Promise
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-deep-navy">
                4-Layer Opportunity Verification
              </h2>
            </div>
            <p className="max-w-md text-sm text-muted-foreground">
              Every opportunity must clear official-domain checks, human admin review, and live link monitoring before reaching students.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ANTI_SCAM_LAYERS.map((layer) => (
              <article key={layer.step} className="card-lift rounded-2xl border border-border bg-card p-6">
                <span className="font-mono text-xs font-bold text-emerald">{layer.step}</span>
                <h3 className="mt-2.5 text-base font-bold text-deep-navy">{layer.title}</h3>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{layer.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-20 border-b border-border bg-card px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald">FAQ</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-deep-navy">
              Common Questions
            </h2>
          </div>
          <div className="mt-10 space-y-3">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-border bg-background p-5 transition-colors hover:border-emerald/30"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-deep-navy">
                  <span>{item.q}</span>
                  <span className="text-lg font-bold text-emerald transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final Editorial CTA */}
      <section className="relative z-20 bg-gradient-to-br from-[#0F2A4A] via-[#0B1727] to-[#070D19] px-5 py-20 text-center text-white sm:px-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Stop guessing your next academic step.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
            Enter your results once, see exactly what you qualify for, and apply with confidence through verified institutional links.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/auth/sign-up"
              className="interactive-press inline-flex items-center justify-center gap-2 rounded-full bg-emerald px-8 py-3.5 text-sm font-bold text-[#0F2A4A] shadow-lg shadow-emerald/25 hover:bg-emerald/90"
            >
              Create Free Account <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/ug/course-matches"
              className="interactive-press inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Preview Course Matching
            </Link>
          </div>
        </div>
      </section>

      {/* Footer with Production Disclaimers */}
      <footer className="relative z-20 border-t border-white/10 bg-[#070D19] px-5 py-12 text-slate-300 sm:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
            <SkulpplyLogo variant="dark" size={32} subtitle="Education Tech Platform" />
            <div className="flex flex-wrap gap-6 text-xs font-medium">
              <Link href="/ug/grade-entry" className="hover:text-emerald-300">Uganda Portal</Link>
              <Link href="/global" className="hover:text-emerald-300">International Portal</Link>
              <Link href="/#how-it-works" className="hover:text-emerald-300">How It Works</Link>
              <Link href="/auth/sign-in" className="hover:text-emerald-300">Sign In</Link>
            </div>
          </div>
          <p className="text-xs leading-5 text-slate-400">
            <strong>Disclaimer:</strong> Cut-off points vary annually based on applicant pool performance and reflect the most recently published official intake. Tuition figures clearly note whether functional fees are included or billed separately.
          </p>
        </div>
      </footer>
    </div>
  );
}
