import { createClient } from "@/lib/supabase/client";
import type { ServiceResult } from "@/types/db";

export interface FullTeacherStats {
  totalExams: number;
  draftExams: number;
  publishedExams: number;
  activeExams: number;
  scheduledExams: number;
  finishedExams: number;
  totalStudents: number;
  totalAttempts: number;
  inProgressAttempts: number;
  completedAttempts: number;
  needsGrading: number;
  unapprovedResults: number;
}

export async function getFullTeacherStats(): Promise<ServiceResult<FullTeacherStats>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };

  const now = new Date().toISOString();

  const [examsRes, attemptsRes, studentsRes, answersRes] = await Promise.all([
    supabase.from("exams").select("status, starts_at, ends_at").eq("teacher_id", user.id),
    supabase.from("exam_attempts").select("status").eq("teacher_id", user.id),
    supabase.from("students").select("id", { count: "exact", head: true }).eq("teacher_id", user.id),
    supabase.from("student_answers").select("id", { count: "exact", head: true }).is("is_correct", null).eq("teacher_id", user.id),
  ]);

  const exams = examsRes.data ?? [];
  const attempts = attemptsRes.data ?? [];

  const stats: FullTeacherStats = {
    totalExams: exams.length,
    draftExams: exams.filter(e => e.status === "draft").length,
    publishedExams: exams.filter(e => e.status === "published").length,
    activeExams: exams.filter(e => e.status === "published" && (!e.starts_at || e.starts_at <= now) && (!e.ends_at || e.ends_at >= now)).length,
    scheduledExams: exams.filter(e => e.status === "scheduled" || (e.status === "published" && e.starts_at && e.starts_at > now)).length,
    finishedExams: exams.filter(e => e.status === "closed" || (e.status === "published" && e.ends_at && e.ends_at < now)).length,
    totalStudents: studentsRes.count ?? 0,
    totalAttempts: attempts.length,
    inProgressAttempts: attempts.filter(a => a.status === "in_progress").length,
    completedAttempts: attempts.filter(a => a.status === "submitted" || a.status === "graded").length,
    needsGrading: answersRes.count ?? 0,
    unapprovedResults: attempts.filter(a => a.status === "submitted").length,
  };

  return { data: stats, error: null };
}
