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
