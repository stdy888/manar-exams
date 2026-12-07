import { createClient } from "@/lib/supabase/client";
import type { ExamRow, ExamSettingsRow, ServiceResult } from "@/types/db";

export interface NewExamInput {
  title: string;
  description?: string;
  instructions?: string;
  durationMinutes?: number;
  maxAttempts?: number;
  accessMode?: string;
}

/** جلب اختبارات المدرس الحالي */
export async function getMyExams(): Promise<ServiceResult<ExamRow[]>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };

  const { data, error } = await supabase
    .from("exams")
    .select("*")
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return { data: null, error: error.message };
  return { data: data ?? [], error: null };
}

export async function getExamById(id: string): Promise<ServiceResult<ExamRow>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("exams")
    .select("*")
    .eq("id", id)
    .single<ExamRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function getExamSettings(
  examId: string
): Promise<ServiceResult<ExamSettingsRow>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("exam_settings")
    .select("*")
    .eq("exam_id", examId)
    .single<ExamSettingsRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

/** إنشاء اختبار + إعداداته الافتراضية */
export async function createExam(
  input: NewExamInput
): Promise<ServiceResult<ExamRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };

  const { data: exam, error } = await supabase
    .from("exams")
    .insert({
      teacher_id: user.id,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      instructions: input.instructions?.trim() || null,
      status: "draft",
      duration_minutes: input.durationMinutes ?? 30,
      total_points: 0,
      shuffle_questions: false,
      shuffle_options: false,
      max_attempts: input.maxAttempts ?? 1,
      access_mode: input.accessMode ?? "all",
    })
    .select("*")
    .single<ExamRow>();

  if (error) return { data: null, error: error.message };

  // إنشاء إعدادات افتراضية
  const { error: sErr } = await supabase.from("exam_settings").insert({
    exam_id: exam.id,
    teacher_id: user.id,
    show_result: true,
    show_correct_answers: false,
    allow_back_navigation: true,
    auto_submit: true,
    save_answers_automatically: true,
    randomize_questions: false,
    randomize_options: false,
    show_question_points: true,
  });

  if (sErr) {
    // لم نتمكن من إنشاء الإعدادات — لكن الاختبار موجود
    console.warn("فشل إنشاء exam_settings:", sErr.message);
  }

  return { data: exam, error: null };
}

export async function updateExamStatus(
  examId: string,
  status: string
): Promise<ServiceResult<ExamRow>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("exams")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", examId)
    .select("*")
    .single<ExamRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function deleteExam(examId: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { error } = await supabase.from("exams").delete().eq("id", examId);
  if (error) return { data: null, error: error.message };
  return { data: true, error: null };
}

/** حذف كل أسئلة الاختبار — يُستخدم عند حذف الاختبار */
export async function deleteExamCascade(examId: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { error: qErr } = await supabase.from("questions").delete().eq("exam_id", examId);
  if (qErr) return { data: null, error: qErr.message };
  return deleteExam(examId);
}

/** تسميات عربية للحالات */
export function examStatusLabel(status: string): string {
  return ({
    draft: "مسودة",
    published: "منشور",
    scheduled: "مجدول",
    running: "جارٍ",
    closed: "منتهٍ",
    finished: "منتهٍ",
    stopped: "متوقف",
    archived: "مؤرشف",
  } as Record<string, string>)[status] ?? status;
}

export function examStatusTone(
  status: string
): "brand" | "success" | "warning" | "danger" | "gray" {
  return ({
    draft: "warning",
    published: "success",
    scheduled: "brand",
    running: "brand",
    closed: "gray",
    finished: "gray",
    stopped: "danger",
  } as const)[status as "draft"] ?? "gray";
}

/** نسخ اختبار كامل مع أسئلته كمسودة جديدة */
export async function duplicateExam(originalId: string): Promise<ServiceResult<ExamRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };

  const { data: original } = await supabase.from("exams").select("*").eq("id", originalId).single<ExamRow>();
  if (!original) return { data: null, error: "الاختبار الأصلي غير موجود" };

  const { data: newExam, error: eErr } = await supabase.from("exams").insert({
    teacher_id: user.id,
    title: `${original.title} (نسخة)`,
    description: original.description,
    instructions: original.instructions,
    subject: original.subject,
    grade_level: original.grade_level,
    status: "draft",
    duration_minutes: original.duration_minutes,
    total_points: original.total_points,
    shuffle_questions: original.shuffle_questions,
    shuffle_options: original.shuffle_options,
    max_attempts: original.max_attempts,
    access_mode: original.access_mode,
    passing_marks: original.passing_marks,
  }).select("*").single<ExamRow>();
  if (eErr || !newExam) return { data: null, error: eErr?.message || "فشل إنشاء النسخة" };

  const { data: questions } = await supabase.from("questions")
    .select("*").eq("exam_id", originalId).order("position");

  if (questions && questions.length > 0) {
    const clones = questions.map((q: any) => ({
      teacher_id: user.id,
      exam_id: newExam.id,
      question_type: q.question_type,
      content: q.content,
      correct_answer: q.correct_answer,
      points: q.points,
      position: q.position,
      is_required: q.is_required,
    }));
    await supabase.from("questions").insert(clones);
  }

  // انسخ الإعدادات
  const { data: settings } = await supabase.from("exam_settings").select("*").eq("exam_id", originalId).single();
  if (settings) {
    await supabase.from("exam_settings").insert({
      exam_id: newExam.id, teacher_id: user.id,
      show_result: settings.show_result, show_correct_answers: settings.show_correct_answers,
      allow_back_navigation: settings.allow_back_navigation, auto_submit: settings.auto_submit,
      save_answers_automatically: settings.save_answers_automatically,
      randomize_questions: settings.randomize_questions, randomize_options: settings.randomize_options,
      show_question_points: settings.show_question_points,
    });
  }

  return { data: newExam, error: null };
}
