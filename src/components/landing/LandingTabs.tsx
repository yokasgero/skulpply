"use client";

import { useState } from "react";

const TRACKS = [
  {
    id: "uganda",
    label: "Uganda Admissions",
    badge: "Old D1–F9 & New A–E",
    title: "Exact PUJAB Weighting, Public Universities First",
    body: "Stop guessing cut-offs. Skulpply applies MoES 2026/2027 Essential (×3), Relevant (×2), Desirable (×1), Subsidiary (+1.0), and +1.5 female affirmative bonus rules across all 10 Public PUJAB universities first, then private NCHE institutions.",
    points: [
      "Degree, Diploma, HEC & Certificate qualification-only display",
      "Transparent tuition per semester & separate functional fees",
      "Tamper-proof grade lock with auditable Admin Unlock requests",
    ],
  },
  {
    id: "global",
    label: "International Track",
    badge: "Region-Locked Opportunities",
    title: "Bachelor's-to-Master's Pathways & Verified Funding",
    body: "International students discover related Master's disciplines from their undergraduate degree alongside scholarships, leadership fellowships, and IT boot camps strictly filtered to their nationality.",
    points: [
      "Zero irrelevant region awards — strict country eligibility filter",
      "Saved shortlist with upcoming deadline indicators",
      "Direct institutional application links after verification",
    ],
  },
  {
    id: "antiscam",
    label: "Anti-Scam Standard",
    badge: "4-Layer Verification",
    title: "Every Opportunity Link Cleared Before Students See It",
    body: "Students are protected from data-harvesting fake scholarship portals through four mandatory layers of verification and continuous automated monitoring.",
    points: [
      "Official domain check (.ac.ug, .edu, .org & government portals)",
      "Manual admin review before any scraped listing goes live",
      "Automated 404/SSL/expiry checks + one-click Report Suspicious Link",
    ],
  },
] as const;

export default function LandingTabs() {
  const [activeId, setActiveId] = useState<(typeof TRACKS)[number]["id"]>("uganda");
  const current = TRACKS.find((t) => t.id === activeId) ?? TRACKS[0];

  return (
    <div className="rounded-3xl border border-border bg-card/90 p-6 shadow-sm backdrop-blur-md sm:p-8">
      <div className="flex flex-wrap gap-2 border-b border-border pb-4" role="tablist" aria-label="Platform capabilities">
        {TRACKS.map((track) => {
          const active = track.id === activeId;
          return (
            <button
              key={track.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveId(track.id)}
              className={`tab-indicator rounded-full px-4 py-2 text-xs font-semibold ${
                active
                  ? "bg-emerald text-[#0F2A4A] shadow-sm"
                  : "bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              {track.label}
            </button>
          );
        })}
      </div>

      <div key={current.id} className="page-transition mt-6 grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-center">
        <div>
          <span className="inline-block rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-[11px] font-bold text-emerald">
            {current.badge}
          </span>
          <h3 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
            {current.title}
          </h3>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {current.body}
          </p>
        </div>
        <ul className="space-y-3 rounded-2xl border border-border bg-background/85 p-5 text-xs leading-5 text-foreground">
          {current.points.map((pt) => (
            <li key={pt} className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
