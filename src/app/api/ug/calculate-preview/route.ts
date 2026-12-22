/**
 * POST /api/ug/calculate-preview
 *
 * Returns the teaser count (number of programmes the student may qualify for)
 * BEFORE DGateway payment. Full course lists are never returned to unpaid
 * clients — per Master Spec Section 9.
 *
 * Body: { curriculum_type, gender, olevel_json, alevel_json, sitting_year }
 */

import { NextResponse } from "next/server";

import {
  MOCK_COURSES,
  MOCK_UNIVERSITIES,
  MOCK_UNIVERSITY_BY_ID,
  computeCourseWeight,
  qualifiesFor,
  type MockStudentGrade,
} from "@/lib/mock-data";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      curriculum_type?: "old" | "new";
      gender?: "male" | "female";
      olevel_json?: Record<string, string>;
      alevel_json?: Record<string, string>;
      sitting_year?: number;
    };

    const student: MockStudentGrade & { gender?: string } = {
      id: "preview-student",
      user_id: "preview-user",
      curriculum_type: body.curriculum_type ?? "old",
      gender: body.gender,
      olevel_json: body.olevel_json ?? {},
      alevel_json: body.alevel_json ?? {},
      alevel_year: body.sitting_year ?? null,
      lock_state: "draft",
      computed_weights_json: null,
      locked_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let teaserCount = 0;

    for (const course of MOCK_COURSES) {
      const university = MOCK_UNIVERSITY_BY_ID[course.university_id];
      if (qualifiesFor({ student, course, university })) {
        teaserCount += 1;
      }
    }

    // Unpaid clients only get the count — never the full list or URLs.
    return NextResponse.json({
      ok: true,
      teaser_count: teaserCount,
      message:
        teaserCount > 0
          ? `You qualify for ${teaserCount} programme(s). Pay UGX 5,000 to unlock full matches.`
          : "No qualifying programmes found with these grades.",
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: "Failed to calculate preview" },
      { status: 500 },
    );
  }
}
