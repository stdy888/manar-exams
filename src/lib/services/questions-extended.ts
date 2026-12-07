import { createClient } from "@/lib/supabase/client";
import type { ServiceResult } from "@/types/db";

export type QuestionKind = "mcq" | "truefalse" | "multi_answer" | "short_answer" | "essay" | "numeric";

export interface QuestionRow {
  id: string; exam_id: string; teacher_id: string;
  question_type: string; content: any; correct_answer: any;
  points: number; position: number; is_required: boolean;
  time_limit_seconds: number | null;
  created_at: string; updated_at: string;
  section_id: string | null; source_bank_question_id: string | null;
}

export async function getExamQuestions(examId: string): Promise<ServiceResult<QuestionRow[]>> {
  const supabase = createClient();
  const { data, error } = await supabase.from("questions").select("*")
    .eq("exam_id", examId).order("position", { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data as QuestionRow[]) ?? [], error: null };
}

export async function createFullQuestion(input: {
  exam_id: string;
  question_type: QuestionKind;
  content: any;
  correct_answer: any;
  points: number;
  position: number;
  time_limit_seconds?: number | null;
}): Promise<ServiceResult<QuestionRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل" };
  const { data, error } = await supabase.from("questions").insert({
    teacher_id: user.id, exam_id: input.exam_id,
    question_type: input.question_type, content: input.content,
    correct_answer: input.correct_answer, points: input.points,
    position: input.position, is_required: true,
    time_limit_seconds: input.time_limit_seconds || null,
  }).select("*").single<QuestionRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function deleteQuestion(id: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { error } = await supabase.from("questions").delete().eq("id", id);
  if (error) return { data: null, error: error.message };
  return { data: true, error: null };
}

export async function updateExamPoints(examId: string): Promise<void> {
  const supabase = createClient();
  const { data } = await supabase.from("questions").select("points").eq("exam_id", examId);
  const total = (data ?? []).reduce((a, q) => a + Number(q.points), 0);
  await supabase.from("exams").update({ total_points: total }).eq("id", examId);
}

export function gradeQuestion(q: QuestionRow, answer: any): { correct: boolean; awarded: number } {
  if (answer == null) return { correct: false, awarded: 0 };
  const ca = q.correct_answer;
  const pts = Number(q.points);

  if (q.question_type === "mcq") {
    const ok = answer === ca?.optionId;
    return { correct: ok, awarded: ok ? pts : 0 };
  }
  if (q.question_type === "truefalse") {
    const ok = answer === ca?.bool;
    return { correct: ok, awarded: ok ? pts : 0 };
  }
  if (q.question_type === "multi_answer") {
    const sel = (answer as string[]) || [];
    const correct = (ca?.optionIds as string[]) || [];
    const allCorrect = sel.length === correct.length && sel.every(x => correct.includes(x));
    return { correct: allCorrect, awarded: allCorrect ? pts : 0 };
  }
  if (q.question_type === "numeric") {
    const num = Number(answer);
    const correctNum = Number(ca?.value ?? 0);
    const tolerance = Number(ca?.tolerance ?? 0);
    const ok = !isNaN(num) && Math.abs(num - correctNum) <= tolerance;
    return { correct: ok, awarded: ok ? pts : 0 };
  }
  return { correct: false, awarded: 0 };
}

export function questionTypeLabel(t: string): string {
  return ({ mcq: "اختيار متعدد", truefalse: "صح/خطأ", multi_answer: "متعدد الإجابات", short_answer: "إجابة قصيرة", essay: "مقالي", numeric: "رقمي", matching: "توصيل" } as Record<string, string>)[t] ?? t;
}

export function questionNeedsManualGrading(t: string): boolean {
  return t === "essay" || t === "short_answer";
}
