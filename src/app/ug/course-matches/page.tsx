"use client";

import { useStudent } from "@/components/ug/StudentContext";
import CourseList from "@/components/ug/CourseList";

export default function CourseMatchesPage() {
  const { student, lockState, paid } = useStudent();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-deep-navy">Course Matches</h2>
        <p className="text-muted-foreground mt-1">
          Only programmes you qualify for are shown. Public universities are
          ranked first (weight vs. cut-off), then private universities.
        </p>
      </div>

      <CourseList
        student={student}
        lockState={lockState}
        paid={paid}
      />
    </div>
  );
}
