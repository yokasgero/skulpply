"use client";

import Link from "next/link";

import { MockCourse, MockUniversity } from "@/lib/mock-data";

interface CourseMatchCardProps {
  course: MockCourse;
  university: MockUniversity;
  weight: number;
  qualifies: boolean;
}

export default function CourseMatchCard({
  course,
  university,
  weight,
  qualifies,
}: CourseMatchCardProps) {
  const tuition = course.tuition_ugx ?? 0;
  const functional = course.functional_fees_ugx ?? 0;
  const totalSem = tuition + functional;

  const cutoff = university.type === "public"
    ? course.cutoff_govt
    : course.cutoff_private;

  const margin = weight - cutoff;

  return (
    <article
      className={`rounded-xl border border-border bg-card p-5 transition-all hover:shadow-md hover:-translate-y-1 ${
        qualifies
          ? "border-emerald/50 bg-emerald/5"
          : "border-gray/100 opacity-60"
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <Link
              href={university.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-deep-navy hover:underline"
            >
              {university.name}
            </Link>
            <span className={`text-xs font-bold rounded-full px-2 py-0.5 ${
              university.type === "public"
                ? "bg-emerald/10 text-emerald-700 border border-emerald/20"
                : "bg-blue/10 text-blue-700 border border-blue/20"
            }`}>
              {university.type === "public" ? "Public" : "Private"}
            </span>
          </div>

          <h3 className="text-lg font-bold text-foreground leading-tight">
            {course.name}
          </h3>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
            <span>{course.code}</span>
            <span className="w-px h-3 bg-border mx-1" />
            <span>{course.award_level.charAt(0).toUpperCase() + course.award_level.slice(1)}</span>
            <span className="w-px h-3 bg-border mx-1" />
            <span>{course.duration_years} years</span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 lg:min-w-[220px]">
          <div className="text-right">
            <span className="block text-xs font-medium text-muted-foreground">
              Weight vs Cut-off
            </span>
            <span
              className={`tabular-nums text-xl font-bold ${
                qualifies ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {weight.toFixed(1)}
              <span className="text-xs font-medium text-muted-foreground">
                vs {cutoff.toFixed(1)}
              </span>
            </span>
            {qualifies ? (
              <span className="text-xs text-emerald-600 font-medium">
                ✓ Qualifies
              </span>
            ) : (
              <span className="text-xs text-red-500 font-medium">
                ✗ Below cut-off
              </span>
            )}
          </div>

          <div className="mt-3 text-right">
            <span className="block text-xs font-medium text-muted-foreground">
              Tuition / Semester
            </span>
            <span className="tabular-nums text-lg font-bold text-foreground">
              UGX {tuition.toLocaleString()}
            </span>
            {functional > 0 && (
              <span className="text-xs text-muted-foreground">
                + UGX {functional.toLocaleString()} functional fees
              </span>
            )}
          </div>

          <div className="mt-3 text-right">
            <span className="block text-xs font-medium text-muted-foreground">
              Margin vs Cut-off
            </span>
            <span
              className={`tabular-nums font-bold ${
                margin >= 0 ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {margin >= 0 ? "+" : ""}{margin.toFixed(1)}
            </span>
          </div>
        </div>
      </div>

      {!qualifies && (
        <div className="mt-4 pt-4 border-t border-border">
          <p className="text-xs text-red-600">
            Your weight ({weight.toFixed(1)}) is below the cut-off
            ({cutoff.toFixed(1)}) for this programme at
            {university.name}.
          </p>
        </div>
      )}
    </article>
  );
}
