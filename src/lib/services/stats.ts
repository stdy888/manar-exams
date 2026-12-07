import { createClient } from "@/lib/supabase/client";
import type { ServiceResult } from "@/types/db";

export interface AdminStats {
  totalUsers: number;
  totalTeachers: number;
  totalAdmins: number;
}

export async function getAdminStats(): Promise<ServiceResult<AdminStats>> {
  const supabase = createClient();
  const { data, error } = await supabase.from("profiles").select("role");
  if (error) return { data: null, error: error.message };
  const rows = data ?? [];
  return {
    data: {
      totalUsers: rows.length,
      totalTeachers: rows.filter((r) => r.role === "teacher").length,
      totalAdmins: rows.filter((r) => r.role === "platform_admin").length,
    },
    error: null,
  };
}

export interface TeacherStats {
  totalExams: number;
  publishedExams: number;
  draftExams: number;
  totalAttempts: number;
  inProgressAttempts: number;
  submittedAttempts: number;
  totalStudents: number;
  totalQuestions: number;
}

export async function getTeacherStats(): Promise<ServiceResult<TeacherStats>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };

  const [examsRes, attemptsRes, studentsRes, qbRes] = await Promise.all([
    supabase.from("exams").select("status"),
    supabase.from("exam_attempts").select("status"),
    supabase.from("students").select("id"),
    supabase.from("question_bank").select("id").eq("is_archived", false),
  ]);

  const exams = examsRes.data ?? [];
  const attempts = attemptsRes.data ?? [];

  return {
    data: {
      totalExams: exams.length,
      publishedExams: exams.filter((e) => e.status === "published").length,
      draftExams: exams.filter((e) => e.status === "draft").length,
      totalAttempts: attempts.length,
      inProgressAttempts: attempts.filter((a) => a.status === "in_progress").length,
      submittedAttempts: attempts.filter((a) => a.status === "submitted" || a.status === "graded").length,
      totalStudents: (studentsRes.data ?? []).length,
      totalQuestions: (qbRes.data ?? []).length,
    },
    error: null,
  };
}
