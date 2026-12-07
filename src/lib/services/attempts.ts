import { createClient } from "@/lib/supabase/client";
import type { ServiceResult } from "@/types/db";

export interface AttemptRow {
  id: string; exam_id: string; teacher_id: string;
  student_id: string | null; student_name: string;
  attempt_number: number; status: string;
  started_at: string; submitted_at: string | null; expires_at: string | null;
  score: number | null; total_points: number | null;
  created_at: string; last_saved_at: string | null; last_activity_at: string | null;
  resume_count: number; submission_reason: string | null;
}

export interface StudentAnswerRow {
  id: string; attempt_id: string; question_id: string; teacher_id: string;
  answer: unknown; is_correct: boolean | null; awarded_points: number;
  answered_at: string;
}

export async function getExamAttempts(examId: string): Promise<ServiceResult<AttemptRow[]>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("exam_attempts").select("*").eq("exam_id", examId)
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: (data as AttemptRow[]) ?? [], error: null };
}

export async function getAttemptById(attemptId: string): Promise<ServiceResult<AttemptRow>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("exam_attempts").select("*").eq("id", attemptId).single<AttemptRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function getAttemptAnswers(attemptId: string): Promise<ServiceResult<StudentAnswerRow[]>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("student_answers").select("*").eq("attempt_id", attemptId);
  if (error) return { data: null, error: error.message };
  return { data: (data as StudentAnswerRow[]) ?? [], error: null };
}

export async function deleteAttempt(attemptId: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  await supabase.from("student_answers").delete().eq("attempt_id", attemptId);
  const { error } = await supabase.from("exam_attempts").delete().eq("id", attemptId);
  if (error) return { data: null, error: error.message };
  return { data: true, error: null };
}

export function attemptStatusLabel(s: string): string {
  return ({ in_progress: "جارٍ", submitted: "مُسلَّم", graded: "مُصحَّح", timeout: "انتهى الوقت", abandoned: "متروك", not_started: "لم يبدأ" } as Record<string, string>)[s] ?? s;
}
export function attemptStatusTone(s: string): "brand" | "success" | "warning" | "danger" | "gray" {
  return ({ in_progress: "warning", submitted: "brand", graded: "success", timeout: "danger", abandoned: "gray" } as const)[s as "in_progress"] ?? "gray";
}
