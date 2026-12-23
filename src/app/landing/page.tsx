import AuroraBackdrop from "@/components/landing/AuroraBackdrop";
import GlobeMotion from "@/components/landing/GlobeMotion";
import SkulpplyLogo from "@/components/SkulpplyLogo";
import Link from "next/link";

/**
 * Landing Page — Concept A (per Master Specification & Prompt.txt Section 3).
 *
 * Volumetric emerald/teal/gold aurora backdrop, smooth 3D glass globe
 * following the aurora ribbon via Lenis + GSAP ScrollTrigger + real spring physics,
 * 5 sequential scroll stops, exit pricing cards, and below-the-fold:
 *   • Anti-Scam 4-Layer Verification Strip
 *   • Transparent Pricing Split (#pricing)
 *   • FAQ
 *   • Footer with official disclaimers
 */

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
    detail: "Our Python freshness worker continuously checks for HTTP 404s, SSL errors, redirects, and passed deadlines.",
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
    q: "What about the New Lower Secondary Curriculum (A–E)?",
    a: "All grading scales and weight factors live in editable Supabase config tables (Admin → Rules Config), so official 2027/2028 MoES A–E conversions go live with zero code deploys.",
  },
  {
    q: "Why do grades lock after paying UGX 5,000?",
    a: "Because UGX 5,000 is a one-time fee per student, grades auto-lock on DGateway payment confirmation to prevent account sharing. If you made a typo, you can submit an edit request for admin review.",
  },
  {
    q: "Are Verified Opportunities Basket prices inclusive of taxes?",
    a: "The Verified Basket is $5/month or $50/year via DGateway (Stripe card rail in USD/EUR/GBP), exclusive of taxes and transaction fees — checkout calculates and displays the exact total automatically.",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-background text-foreground">
      {/* Volumetric aurora backdrop behind everything */}
      <AuroraBackdrop />

      {/* Globe motion + scroll stops + exit pricing */}
      <GlobeMotion />

      {/* Student Pathways */}
      <section className="relative z-20 border-y border-border bg-background px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald">Start here</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-deep-navy sm:text-4xl">
              Choose your student pathway
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
              Go straight to the workspace that fits you, or scroll through the 3D globe showcase above.
            </p>
          </div>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <article className="pathway-card card-lift rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald/10 text-xl font-bold text-emerald" aria-hidden="true">UG</span>
                <span className="rounded-full border border-emerald/20 bg-emerald/5 px-3 py-1 text-[11px] font-semibold text-emerald">Uganda · 2026/27</span>
              </div>
              <h3 className="mt-5 text-2xl font-bold text-deep-navy">Find your course options</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
                Enter your O-Level and A-Level results, preview your teaser count, and unlock public-first university matches.
              </p>
              <div className="mt-5 flex flex-wrap gap-2" aria-label="Uganda workspace features">
                {["Old & New curriculum", "Public universities first", "Grade edit requests"].map((item) => (
                  <span key={item} className="rounded-full bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">
                    {item}
                  </span>
                ))}
              </div>
              <Link
                href="/ug/grade-entry"
                className="interactive-press mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-deep-navy px-5 text-sm font-bold text-white shadow-lg shadow-deep-navy/15 hover:bg-deep-navy/90"
              >
                Open Uganda workspace <span aria-hidden="true">→</span>
              </Link>
            </article>

            <article className="pathway-card card-lift rounded-3xl border border-[#20354e] bg-[#0b1727] p-6 text-white shadow-xl shadow-slate-950/10 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-emerald-300/20 bg-emerald-300/10 text-xl font-bold text-emerald-200" aria-hidden="true">GL</span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300">International</span>
              </div>
              <h3 className="mt-5 text-2xl font-bold">Plan your next degree</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
                Match your Bachelor&apos;s degree to Master&apos;s fields, browse region-locked scholarships, and bookmark deadlines.
              </p>
              <div className="mt-5 flex flex-wrap gap-2" aria-label="International workspace features">
                {["Master’s pathways", "Region-eligible opportunities", "Saved listings"].map((item) => (
                  <span key={item} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">
                    {item}
                  </span>
                ))}
              </div>
              <Link
                href="/global"
                className="interactive-press mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald px-5 text-sm font-bold text-deep-navy shadow-lg shadow-emerald/10 hover:bg-emerald/90"
              >
                Open international workspace <span aria-hidden="true">→</span>
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* Anti-Scam 4-Layer Verification Strip */}
      <section className="relative z-20 border-b border-border bg-card px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald/20 bg-emerald/10 px-3 py-1 text-xs font-bold text-emerald">
                <span className="h-2 w-2 rounded-full bg-emerald" />
                Anti-Scam Guarantee
              </span>
              <h2 className="mt-3 text-2xl font-bold text-deep-navy sm:text-3xl">
                4-Layer Opportunity Verification
              </h2>
            </div>
            <p className="max-w-md text-sm text-muted-foreground">
              Built on the official NCHE registry (64 universities, 22 ODAIs, 67 OTIs, and 17 campuses — 170 institutions total).
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ANTI_SCAM_LAYERS.map((layer) => (
              <article key={layer.step} className="card-lift rounded-2xl border border-border bg-background p-5">
                <span className="font-mono text-xs font-bold text-emerald">{layer.step}</span>
                <h3 className="mt-2 text-base font-bold text-deep-navy">{layer.title}</h3>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">{layer.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Pricing Split */}
      <section id="pricing" className="relative z-20 border-b border-border bg-background px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald">DGateway Unified Payments</p>
            <h2 className="mt-2 text-3xl font-bold text-deep-navy">Transparent Pricing</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Local Mobile Money (iotec / relworx) and international Stripe cards via one verified checkout.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <article className="card-lift rounded-3xl border border-border bg-card p-7 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald">Uganda Students</span>
              <p className="mt-3 text-4xl font-extrabold tabular-nums text-deep-navy">UGX 5,000</p>
              <p className="mt-1 text-xs text-muted-foreground">One-time fee · MTN &amp; Airtel Mobile Money (+8% fee)</p>
              <ul className="mt-5 space-y-2 text-sm text-muted-foreground">
                <li>• Full PUJAB weight &amp; cut-off matching</li>
                <li>• 10 Public universities ranked first, Private second</li>
                <li>• Degree, Diploma, HEC &amp; Certificate routes</li>
              </ul>
              <Link
                href="/ug/grade-entry"
                className="interactive-press mt-6 inline-flex w-full items-center justify-center rounded-xl bg-deep-navy px-5 py-3 text-sm font-bold text-white hover:bg-deep-navy/90"
              >
                Start Grade Entry →
              </Link>
            </article>
            <article className="card-lift rounded-3xl border border-emerald/30 bg-[#0b1727] p-7 text-white shadow-xl">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">Verified Opportunities Basket</span>
              <p className="mt-3 text-4xl font-extrabold tabular-nums">$5 / mo · $50 / yr</p>
              <p className="mt-1 text-xs text-slate-300">Exclusive of taxes &amp; fees · Stripe card rail (USD/EUR/GBP)</p>
              <ul className="mt-5 space-y-2 text-sm text-slate-200">
                <li>• Authentic Scholarships, Fellowships &amp; IT Boot Camps</li>
                <li>• Strictly region-locked to your eligible country</li>
                <li>• Direct official apply links &amp; deadline tracking</li>
              </ul>
              <Link
                href="/global/subscription"
                className="interactive-press mt-6 inline-flex w-full items-center justify-center rounded-xl bg-emerald px-5 py-3 text-sm font-bold text-[#0F2A4A] hover:bg-emerald/90"
              >
                View Basket Plans →
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-20 border-b border-border bg-card px-6 py-16">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-center text-2xl font-bold text-deep-navy sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((item) => (
              <details key={item.q} className="group rounded-2xl border border-border bg-background p-5">
                <summary className="cursor-pointer list-none font-semibold text-deep-navy flex items-center justify-between gap-4">
                  <span>{item.q}</span>
                  <span className="text-emerald transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer with Production Disclaimers */}
      <footer className="relative z-20 bg-[#070D19] px-6 py-12 text-slate-300">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
            <SkulpplyLogo variant="dark" size={32} subtitle="Education Tech Platform" />
            <div className="flex flex-wrap gap-5 text-xs">
              <Link href="/ug/grade-entry" className="hover:text-emerald-300">Uganda Portal</Link>
              <Link href="/global" className="hover:text-emerald-300">International Portal</Link>
              <Link href="/auth/sign-in" className="hover:text-emerald-300">Sign In</Link>
              <Link href="/auth/sign-up" className="hover:text-emerald-300">Get Matched</Link>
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
