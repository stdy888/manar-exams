import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("t");

  const supabase = createAdminClient();
  const { data: exam, error } = await supabase
    .from("exams")
    .select("id, title, description, instructions, duration_minutes, total_points, max_attempts, access_mode, access_code_hash, share_token, status, starts_at, ends_at, teacher_id, subject, grade_level, passing_marks")
    .eq("id", id).single();

  if (error || !exam) return NextResponse.json({ error: "الاختبار غير موجود" }, { status: 404 });
  if (exam.status !== "published") return NextResponse.json({ error: "الاختبار غير منشور بعد" }, { status: 403 });

  if (exam.share_token && exam.share_token !== token) {
    return NextResponse.json({ error: "رابط الاختبار غير صالح أو منتهي" }, { status: 403 });
  }

  const now = new Date();
  if (exam.starts_at && new Date(exam.starts_at) > now) {
    const dt = new Date(exam.starts_at);
    const formatted = dt.toLocaleString("ar-SA", { dateStyle: "long", timeStyle: "short" });
    return NextResponse.json({ 
      error: `لم يبدأ الاختبار بعد. موعد البداية: ${formatted}`,
      starts_at: exam.starts_at,
    }, { status: 403 });
  }
  if (exam.ends_at && new Date(exam.ends_at) < now) {
    return NextResponse.json({ error: "انتهى وقت الاختبار" }, { status: 403 });
  }

  const { count } = await supabase.from("questions").select("*", { count: "exact", head: true }).eq("exam_id", id);
  const { count: attemptCount } = await supabase.from("exam_attempts").select("*", { count: "exact", head: true }).eq("exam_id", id);
  const { data: teacher } = await supabase.from("profiles").select("full_name").eq("id", exam.teacher_id).single();

  const { access_code_hash, share_token, ...safeExam } = exam;

  return NextResponse.json({
    ...safeExam,
    requires_code: exam.access_mode === "code" && !!exam.access_code_hash,
    questions_count: count || 0,
    attempts_count: attemptCount || 0,
    is_full: attemptCount != null && attemptCount >= exam.max_attempts,
    teacher_name: teacher?.full_name || "—",
  });
}
