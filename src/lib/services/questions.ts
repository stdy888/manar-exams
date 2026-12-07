import { createClient } from "@/lib/supabase/client";
import type { ServiceResult } from "@/types/db";

export interface QuestionRow {
  id: string; exam_id: string; teacher_id: string;
  question_type: string; content: any; correct_answer: any;
  points: number; position: number; is_required: boolean;
  created_at: string; updated_at: string;
  section_id: string | null; source_bank_question_id: string | null;
}

export interface NewQuestionInput {
  exam_id: string;
  question_type: "mcq" | "truefalse" | "matching";
  content: any; correct_answer: any;
  points: number; position: number;
}

export async function getExamQuestions(examId: string): Promise<ServiceResult<QuestionRow[]>> {
  const supabase = createClient();
  const { data, error } = await supabase.from("questions").select("*")
    .eq("exam_id", examId).order("position", { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data as QuestionRow[]) ?? [], error: null };
}

export async function createQuestion(input: NewQuestionInput): Promise<ServiceResult<QuestionRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { data, error } = await supabase.from("questions").insert({
    teacher_id: user.id, exam_id: input.exam_id,
    question_type: input.question_type, content: input.content,
    correct_answer: input.correct_answer, points: input.points,
    position: input.position, is_required: true,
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
  if (q.question_type === "mcq") {
    const correct = answer === ca?.optionId;
    return { correct, awarded: correct ? Number(q.points) : 0 };
  }
  if (q.question_type === "truefalse") {
    const correct = answer === ca?.bool;
    return { correct, awarded: correct ? Number(q.points) : 0 };
  }
  if (q.question_type === "matching") {
    const s = (answer || {}) as Record<string, string>;
    const c = (ca?.matches || {}) as Record<string, string>;
    const keys = Object.keys(c);
    if (keys.length === 0) return { correct: false, awarded: 0 };
    let matched = 0;
    for (const k of keys) if (s[k] === c[k]) matched++;
    const ratio = matched / keys.length;
    const awarded = Math.round(ratio * Number(q.points) * 100) / 100;
    return { correct: ratio === 1, awarded };
  }
  return { correct: false, awarded: 0 };
}

export function questionTypeLabel(t: string): string {
  return ({ mcq: "اختيار متعدد", truefalse: "صح/خطأ", matching: "توصيل" } as Record<string, string>)[t] ?? t;
}
