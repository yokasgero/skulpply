"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";

import { type MockStudentGrade } from "@/lib/mock-data";

interface StudentContextValue {
  student: MockStudentGrade & { gender?: string };
  lockState:
    | "draft"
    | "submitted"
    | "locked"
    | "unlock_requested"
    | "admin_unlocked";
  paid: boolean;
  setStudent: (student: MockStudentGrade & { gender?: string }) => void;
  setLockState: (
    state:
      | "draft"
      | "submitted"
      | "locked"
      | "unlock_requested"
      | "admin_unlocked",
  ) => void;
  setPaid: (paid: boolean) => void;
}

const StudentContext = createContext<StudentContextValue | undefined>(undefined);

export function StudentProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<MockStudentGrade & { gender?: string }>({
    curriculum_type: "old",
    gender: "",
    olevel_json: {},
    alevel_json: {},
    alevel_year: null,
    lock_state: "draft",
    computed_weights_json: null,
    locked_at: null,
    id: "mock-student-1",
    user_id: "mock-user-1",
    created_at: "",
    updated_at: "",
  });

  useEffect(() => {
    const now = new Date().toISOString();
    setStudent((prev) => ({ ...prev, created_at: now, updated_at: now }));
  }, []);
  const [lockState, setLockState] = useState<
    "draft" | "submitted" | "locked" | "unlock_requested" | "admin_unlocked"
  >("draft");
  const [paid, setPaid] = useState<boolean>(false);

  const value: StudentContextValue = {
    student,
    lockState,
    paid,
    setStudent,
    setLockState,
    setPaid,
  };

  return (
    <StudentContext.Provider value={value}>{children}</StudentContext.Provider>
  );
}

export function useStudent() {
  const ctx = useContext(StudentContext);
  if (!ctx) {
    throw new Error("useStudent must be used within a StudentProvider");
  }
  return ctx;
}
