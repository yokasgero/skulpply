import HowItWorks3D from "@/components/landing/HowItWorks3D";
import LandingTabs from "@/components/landing/LandingTabs";
import SkulpplyLogo from "@/components/SkulpplyLogo";
import Link from "next/link";

/**
 * Skulpply Public Landing Page — Bright, lively, minimalist editorial design.
 *
 * Uses bright, on-theme student photography (`hero-students.jpg` and
 * `study-focus.jpg`) softly blended so typography remains crisp, plus an
 * interactive Platform Track Explorer. Zero logged-in links exposed.
 */

const METRICS = [
  { value: "64", label: "NCHE-accredited universities" },
  { value: "10", label: "Public PUJAB universities" },
  { value: "170", label: "Total accredited institutions" },
  { value: "4-Layer", label: "Anti-scam link verification" },
] as const;

const FAQS = [
  {
    q: "How does the Ugandan PUJAB weight calculator work?",
    a: "Skulpply follows the MoES 2026/2027 admissions formula: A-Level principal grades (A=6..F=0) weighted by Essential (×3), Relevant (×2), and Desirable (×1), plus Subsidiary passes (+1.0), Old O-Level grades (0.3/0.2/0.1/0.0), and the +1.5 female affirmative bonus.",
  },
  {
    q: "How are New Lower Secondary Curriculum (A–E) grades handled?",
    a: "All grading scales and weight factors live in editable database config tables so official MoES A–E conversions go live with zero code deploys.",
  },
  {
    q: "Why are Public Universities ranked before Private Universities?",
    a: "Skulpply ranks the 10 public PUJAB universities first by comparing your calculated weight against the most recent official cut-off, followed by accredited private universities matched by minimum entry requirements.",
  },
  {
    q: "How does Skulpply protect students from fake scholarship links?",
    a: "Every listing must pass official-domain validation (.ac.ug, .edu, .org), manual admin approval, automated broken-link/deadline expiry checks, and continuous student reporting.",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-[100svh] flex-col bg-background text-foreground">
      {/* Bright, Lively Editorial Hero with clearly visible student collaboration photography */}
      <section className="relative overflow-hidden px-5 pb-24 pt-36 sm:px-8 sm:pb-32 sm:pt-44">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <img
            src="/images/hero-students.jpg"
            alt=""
            className="h-full w-full object-cover object-center opacity-70 brightness-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to bottom, var(--app-background) 0%, color-mix(in srgb, var(--app-background) 18%, transparent) 22%, color-mix(in srgb, var(--app-background) 18%, transparent) 78%, var(--app-background) 100%)",
            }}
          />
        </div>

        <div className="relative mx-auto max-w-3xl rounded-3xl border border-border/60 bg-background/75 px-6 py-10 text-center shadow-xl backdrop-blur-md sm:px-10 sm:py-12">
          <p className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-emerald/30 bg-card/90 px-3.5 py-1 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur-sm sm:text-xs">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald" />
            Uganda &amp; International Admissions · 2026/2027
          </p>

          <h1 className="mt-7 text-4xl font-extrabold tracking-tight text-foreground sm:text-6xl sm:leading-[1.08]">
            Eliminate guesswork.{" "}
            <span className="text-emerald">Find what you qualify for.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-foreground/80 sm:text-lg">
            Skulpply matches your official exam results to accredited university
            programmes and protects you from fake scholarship links online.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/auth/sign-up"
              className="interactive-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald px-8 text-sm font-bold text-[#0F2A4A] shadow-lg shadow-emerald/20 hover:bg-emerald/90 sm:w-auto"
            >
              Get Started <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/auth/sign-in"
              className="interactive-press inline-flex min-h-12 w-full items-center justify-center rounded-full border border-border bg-card/90 px-8 text-sm font-semibold text-foreground backdrop-blur-sm hover:bg-card sm:w-auto"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Hairline NCHE Metrics Strip */}
      <section className="border-y border-border bg-card px-5 py-10 sm:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 lg:grid-cols-4">
          {METRICS.map((m) => (
            <div key={m.label} className="border-l-2 border-emerald pl-4">
              <p className="text-3xl font-extrabold tabular-nums tracking-tight text-foreground">
                {m.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                {m.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Platform Explorer Tabs */}
      <section id="features" className="scroll-mt-16 border-b border-border px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-8">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">
              Built for clarity
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
              Explore what happens inside your portal
            </h2>
          </div>

          <LandingTabs />
        </div>
      </section>

      {/* How It Works with bright student study desk photography */}
      <section id="how-it-works" className="relative scroll-mt-16 overflow-hidden border-b border-border bg-card px-5 py-20 sm:px-8 sm:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <img
            src="/images/study-focus.jpg"
            alt=""
            className="h-full w-full object-cover object-center opacity-55 brightness-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to bottom, var(--app-surface) 0%, color-mix(in srgb, var(--app-surface) 30%, transparent) 30%, color-mix(in srgb, var(--app-surface) 30%, transparent) 70%, var(--app-surface) 100%)",
            }}
          />
        </div>

        <div className="relative mx-auto max-w-6xl">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald">
              How it works
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
              Three steps from sign-up to clarity
            </h2>
          </div>

          <HowItWorks3D />
        </div>
      </section>

      {/* Minimalist FAQ */}
      <section id="faq" className="scroll-mt-16 border-b border-border px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Frequently asked questions
          </h2>

          <div className="mt-8 divide-y divide-border border-y border-border">
            {FAQS.map((item) => (
              <details key={item.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground sm:text-base">
                  <span>{item.q}</span>
                  <span className="text-lg font-medium text-emerald transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="bg-card px-5 py-12 text-muted-foreground sm:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
            <SkulpplyLogo variant="auto" size={30} subtitle="Education Tech Platform" />
            <div className="flex flex-wrap gap-6 text-xs font-medium">
              <Link href="/#features" className="hover:text-foreground">
                Features
              </Link>
              <Link href="/#how-it-works" className="hover:text-foreground">
                How It Works
              </Link>
              <Link href="/#faq" className="hover:text-foreground">
                FAQ
              </Link>
              <Link href="/auth/sign-in" className="hover:text-foreground">
                Sign In
              </Link>
              <Link href="/auth/sign-up" className="hover:text-foreground">
                Get Started
              </Link>
            </div>
          </div>
          <p className="text-xs leading-5">
            <strong>Disclaimer:</strong> Cut-off points vary annually based on
            applicant pool performance and reflect the most recently published
            official intake. Tuition figures clearly note whether functional
            fees are included or billed separately.
          </p>
        </div>
      </footer>
    </div>
  );
}
