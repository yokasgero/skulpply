"use client";

import { useState, useMemo, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";

import {
  MOCK_UNIVERSITIES,
  MOCK_COURSES,
  MOCK_UNIVERSITY_BY_ID,
  AWARD_LEVELS,
  computeCourseWeight,
  qualifiesFor,
  type MockStudentGrade,
} from "@/lib/mock-data";
import WeightingBanner from "./WeightingBanner";
import CourseMatchCard from "./CourseMatchCard";

interface CourseListProps {
  student: MockStudentGrade & { gender?: string };
  lockState:
    | "draft"
    | "submitted"
    | "locked"
    | "unlock_requested"
    | "admin_unlocked";
  paid: boolean;
}

export default function CourseList({
  student,
  lockState,
  paid,
}: CourseListProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [activeSection, setActiveSection] = useState<
    "public" | "private" | "all"
  >("public");
  const [activeAward, setActiveAward] = useState<string>("all");

  /** Compute match for every course the student qualifies for */
  const matches = useMemo(() => {
    const list: Array<{
      course: typeof MOCK_COURSES[number];
      university: typeof MOCK_UNIVERSITIES[number];
      weight: number;
      qualifies: boolean;
    }> = [];

    for (const course of MOCK_COURSES) {
      const university = MOCK_UNIVERSITY_BY_ID[course.university_id];
      const { totalWeight } = computeCourseWeight({ student, course });
      const q = qualifiesFor({ student, course, university });
      list.push({ course, university, weight: totalWeight, qualifies: q });
    }

    // Public universities first (weight desc), then private
    return list.sort((a, b) => {
      const aPublic = a.university.type === "public";
      const bPublic = b.university.type === "public";
      if (aPublic && !bPublic) return -1;
      if (!aPublic && bPublic) return 1;
      return b.weight - a.weight;
    });
  }, [student]);

  const filtered = useMemo(() => {
    return matches.filter((m) => {
      // Strict Qualification-Only Display: only show qualifying programmes
      if (!m.qualifies) return false;

      // Section filter: public / private / all
      if (activeSection === "public" && m.university.type !== "public")
        return false;
      if (activeSection === "private" && m.university.type !== "private")
        return false;

      // Award level filter
      if (activeAward !== "all" && m.course.award_level !== activeAward)
        return false;

      return true;
    });
  }, [matches, activeSection, activeAward]);

  const handleSection = useCallback(
    (s: "public" | "private" | "all") => {
      setActiveSection(s);
    },
    [],
  );

  const handleAward = useCallback((award: string) => {
    setActiveAward(award);
  }, []);

  const publicCount = matches.filter(
    (m) => m.qualifies && m.university.type === "public",
  ).length;
  const privateCount = matches.filter(
    (m) => m.qualifies && m.university.type !== "public",
  ).length;

  const qualifyingWeight = matches.reduce(
    (acc, m) => (m.qualifies ? Math.max(acc, m.weight) : acc),
    0,
  );

  const breakdown = [
    `O-Level + A-Level base`,
    student.gender === "female" ? `Female bonus +${1.5}` : null,
    `Best programme weight: ${qualifyingWeight.toFixed(1)}`,
  ].filter(Boolean) as string[];

  if (!paid) {
    return (
      <div className="rounded-xl border border-amber/20 bg-amber/5 p-8 text-center">
        <h3 className="text-lg font-bold text-deep-navy mb-2">
          Course Matches — Locked
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          Pay the UGX 5,000 DGateway fee on the Grade Entry page to unlock your
          full course matches with weight vs. cut-off, tuition, and duration.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Weight summary banner */}
      <WeightingBanner
        totalWeight={qualifyingWeight}
        breakdown={breakdown}
        lockState={lockState}
      />

      {/* Section tabs: Public first → Private */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
          Public universities first → Private universities
        </span>
        <div className="ml-4 flex gap-1 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => handleSection("public")}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeSection === "public"
                ? "bg-emerald text-light-canvas"
                : "text-muted-foreground hover:bg-muted/50"
            }`}
          >
            Public ({publicCount})
          </button>
          <button
            onClick={() => handleSection("private")}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeSection === "private"
                ? "bg-blue text-light-canvas"
                : "text-muted-foreground hover:bg-muted/50"
            }`}
          >
            Private ({privateCount})
          </button>
          <button
            onClick={() => handleSection("all")}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeSection === "all"
                ? "bg-deep-navy text-light-canvas"
                : "text-muted-foreground hover:bg-muted/50"
            }`}
          >
            All ({filtered.length})
          </button>
        </div>
      </div>

      {/* Award filter pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button
          onClick={() => handleAward("all")}
          className={`px-3 py-1.5 rounded-full border border-border bg-background text-sm font-medium transition-colors ${
            activeAward === "all"
              ? "bg-deep-navy text-light-canvas border-deep-navy"
              : "text-muted-foreground hover:bg-muted/50"
          }`}
        >
          All Qualifications
        </button>
        {AWARD_LEVELS.map((level) => (
          <button
            key={level.value}
            onClick={() => handleAward(level.value)}
            className={`px-3 py-1.5 rounded-full border border-border bg-background text-sm font-medium transition-colors ${
              activeAward === level.value
                ? "bg-emerald text-light-canvas border-emerald"
                : "text-muted-foreground hover:bg-muted/50"
            }`}
          >
            {level.label}
          </button>
        ))}
      </div>

      {/* Results count */}
      <p className="text-sm font-medium text-foreground">
        {filtered.length} qualifying programme{filtered.length !== 1 ? "s" : ""}
        {filtered.length === 0 ? " — try adjusting your grades or filters" : ""}
      </p>

      {/* Course cards grid */}
      <div className="grid gap-4">
        {filtered.map((m) => (
          <CourseMatchCard
            key={m.course.id}
            course={m.course}
            university={m.university}
            weight={m.weight}
            qualifies={m.qualifies}
          />
        ))}
      </div>
    </div>
  );
}
