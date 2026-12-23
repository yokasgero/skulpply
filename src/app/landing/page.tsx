import AuroraBackdrop from "@/components/landing/AuroraBackdrop";
import GlobeMotion from "@/components/landing/GlobeMotion";
import Link from "next/link";

/**
 * Landing Page — Concept A (per Master Specification Section 8).
 *
 * Volumetric emerald/teal/gold aurora backdrop, spinning translucent 3D prism
 * globe following the aurora ribbon via GSAP ScrollTrigger + MotionPathPlugin,
 * 5 sequential scroll stops, and exit pricing cards (UGX 5,000 vs. $5/mo ·
 * $50/yr).
 *
 * Placeholder hero stats replaced with verified launch copy: 64 NCHE-accredited
 * universities.
 */

export default function LandingPage() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-background text-foreground">
      {/* Volumetric aurora backdrop behind everything */}
      <AuroraBackdrop />

      {/* Globe motion + scroll stops + exit pricing */}
      <GlobeMotion />

      <section className="relative z-20 border-y border-border bg-background px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald">Start here</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-deep-navy sm:text-4xl">Choose your student pathway</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">Go straight to the workspace that fits you. You can explore the landing animation at your own pace.</p>
          </div>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <article className="pathway-card card-lift rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald/10 text-xl text-emerald" aria-hidden="true">UG</span>
                <span className="rounded-full border border-emerald/20 bg-emerald/5 px-3 py-1 text-[11px] font-semibold text-emerald">Uganda · 2026/27</span>
              </div>
              <h3 className="mt-5 text-2xl font-bold text-deep-navy">Find your course options</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Enter your O-Level and A-Level results, review your grade profile, and follow verified course matches as catalogue data becomes available.</p>
              <div className="mt-5 flex flex-wrap gap-2" aria-label="Uganda workspace features">
                {["Old & New curriculum", "Public universities first", "Grade edit requests"].map((item) => <span key={item} className="rounded-full bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground">{item}</span>)}
              </div>
              <Link href="/ug/grade-entry" className="interactive-press mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-deep-navy px-5 text-sm font-bold text-white shadow-lg shadow-deep-navy/15 hover:bg-deep-navy/90">Open Uganda workspace <span aria-hidden="true">→</span></Link>
            </article>
            <article className="pathway-card card-lift rounded-3xl border border-[#20354e] bg-[#0b1727] p-6 text-white shadow-xl shadow-slate-950/10 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-emerald-300/20 bg-emerald-300/10 text-xl text-emerald-200" aria-hidden="true">GL</span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300">International</span>
              </div>
              <h3 className="mt-5 text-2xl font-bold">Plan your next degree</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Save your bachelor’s field, explore the verified opportunities basket, and manage your country and account preferences.</p>
              <div className="mt-5 flex flex-wrap gap-2" aria-label="International workspace features">
                {["Master’s pathways", "Region-eligible opportunities", "Saved listings"].map((item) => <span key={item} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">{item}</span>)}
              </div>
              <Link href="/global" className="interactive-press mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald px-5 text-sm font-bold text-deep-navy shadow-lg shadow-emerald/10 hover:bg-emerald/90">Open international workspace <span aria-hidden="true">→</span></Link>
            </article>
          </div>
        </div>
      </section>

      {/* Verified launch copy strip below the scroll sequence */}
      <section className="relative z-20 border-t border-border bg-card py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between gap-4 mb-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald/10 px-3 py-1 text-xs font-bold text-emerald border border-emerald/20">
              <span className="w-2 h-2 rounded-full bg-emerald" />
              Verified launch copy
            </span>
            <h2 className="text-2xl font-bold text-deep-navy">
              64 NCHE-accredited universities
            </h2>
          </div>
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl">
            Skulpply launches with data grounded in the official National
            Council for Higher Education (NCHE) registry — 64 universities
            alongside 22 ODAIs, 67 OTIs, and 17 campuses (170 institutions
            total). Every opportunity in the Verified Basket passes
            official-domain validation, manual admin review, and automated
            broken-link/expiry checks.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              "64 universities (NCHE registry)",
              "10 public universities (PUJAB formula)",
              "+1.5 female affirmative bonus",
              "$5/mo · $50/yr Verified Basket",
            ].map((item) => (
              <div
                key={item}
                className="rounded-xl border border-border bg-background p-5"
              >
                <span className="tabular-nums text-2xl font-bold text-deep-navy block mb-1">
                  {item.split(" ")[0]}
                </span>
                <span className="text-xs text-muted-foreground uppercase tracking-wider">
                  {item.split(" ").slice(1).join(" ")}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/ug/grade-entry"
              className="flex h-12 w-full sm:w-auto items-center justify-center rounded-xl bg-deep-navy px-6 font-semibold text-light-canvas shadow-lg shadow-deep-navy/20 hover:bg-deep-navy/90 transition-colors"
            >
              Uganda Interface →
            </Link>
            <Link
              href="/global"
              className="flex h-12 w-full sm:w-auto items-center justify-center rounded-xl border border-deep-navy/20 bg-card px-6 font-semibold text-deep-navy hover:bg-deep-navy/5 transition-colors"
            >
              International Interface →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
