import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <main className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="max-w-2xl w-full text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald/10 px-4 py-1.5 text-sm font-semibold text-emerald border border-emerald/20 mb-8">
            <span className="w-2 h-2 rounded-full bg-emerald" />
            Foundation • Step 1 of 5
          </div>
          <div className="inline-flex items-center justify-center gap-2 rounded-full bg-deep-navy/50 px-3 py-1 text-xs font-medium text-emerald/40 border border-emerald/20 mb-10">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald/60 animate-pulse" />
            Next.js + Tailwind + Supabase + Design Tokens + Profile Switcher
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-deep-navy mb-6">
            Skulpply
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground mb-10 leading-relaxed">
            Dual-interface student course matching and anti-scam verified
            opportunities basket for Ugandan and international students.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/ug/grade-entry"
              className="flex h-14 w-full sm:w-auto items-center justify-center rounded-xl bg-deep-navy px-6 font-semibold text-light-canvas shadow-lg shadow-deep-navy/20 hover:bg-deep-navy/90 transition-colors"
            >
              Uganda Interface →
            </Link>
            <Link
              href="/global"
              className="flex h-14 w-full sm:w-auto items-center justify-center rounded-xl border border-deep-navy/20 bg-card px-6 font-semibold text-deep-navy hover:bg-deep-navy/5 transition-colors"
            >
              International Interface →
            </Link>
          </div>
          <div className="mt-12 flex flex-col gap-2 text-sm text-muted-foreground">
            <p>Build order per Master Specification:</p>
            <p className="text-[0.85em]">
              1. Foundation ←&nbsp;2. Core Pages&nbsp;3. Payments + Scraper&nbsp;4. Landing Page&nbsp;5. Auth
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
