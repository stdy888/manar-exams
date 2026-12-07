import { createClient } from "@/lib/supabase/client";
import type { ServiceResult } from "@/types/db";

export interface QuestionBankRow {
  id: string;
  teacher_id: string;
  title: string;
  question_type: string;
  content: { text: string; options?: { id: string; text: string }[] };
  correct_answer: { optionId?: string; bool?: boolean } | null;
  explanation: string | null;
  default_points: number;
  difficulty: string;
  category: string | null;
  tags: string[];
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface NewQuestionBankInput {
  title: string;
  question_type: "mcq" | "truefalse";
  content: { text: string; options?: { id: string; text: string }[] };
  correct_answer: { optionId?: string; bool?: boolean };
  explanation?: string;
  default_points: number;
  difficulty?: "easy" | "medium" | "hard";
  category?: string;
}

export async function getMyQuestionBank(): Promise<ServiceResult<QuestionBankRow[]>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("question_bank")
    .select("*")
    .eq("is_archived", false)
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []) as QuestionBankRow[], error: null };
}

export async function createQuestionBankItem(input: NewQuestionBankInput): Promise<ServiceResult<QuestionBankRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { data, error } = await supabase
    .from("question_bank")
    .insert({
      teacher_id: user.id,
      title: input.title.trim(),
      question_type: input.question_type,
      content: input.content,
      correct_answer: input.correct_answer,
      explanation: input.explanation?.trim() || null,
      default_points: input.default_points,
      difficulty: input.difficulty ?? "medium",
      category: input.category?.trim() || null,
      tags: [],
    })
    .select("*")
    .single<QuestionBankRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function archiveQuestionBankItem(id: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { error } = await supabase
    .from("question_bank")
    .update({ is_archived: true, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { data: null, error: error.message };
  return { data: true, error: null };
}

export async function deleteQuestionBankItem(id: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { error } = await supabase.from("question_bank").delete().eq("id", id);
  if (error) return { data: null, error: error.message };
  return { data: true, error: null };
}

export function questionTypeLabel(t: string): string {
  return ({ mcq: "اختيار متعدد", truefalse: "صح/خطأ", matching: "توصيل" } as Record<string, string>)[t] ?? t;
}
export function difficultyLabel(d: string): string {
  return ({ easy: "سهل", medium: "متوسط", hard: "صعب" } as Record<string, string>)[d] ?? d;
}
