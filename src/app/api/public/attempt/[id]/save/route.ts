import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasAttemptSession } from "@/lib/services/public-attempt-session";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { question_id, answer } = await req.json();
    if (!question_id) return NextResponse.json({ error: "question_id مطلوب" }, { status: 400 });

    const supabase = createAdminClient();
    const { data: attempt } = await supabase.from("exam_attempts")
      .select("id, status, expires_at, teacher_id, exam_id")
      .eq("id", id).single();
    if (!attempt) return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
    if (!await hasAttemptSession(req, id))
      return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
    if (attempt.status !== "in_progress")
      return NextResponse.json({ error: "الاختبار مكتمل" }, { status: 400 });
    if (attempt.expires_at && new Date(attempt.expires_at) < new Date())
      return NextResponse.json({ error: "انتهى الوقت" }, { status: 403 });

    const { data: question } = await supabase.from("questions")
      .select("id").eq("id", question_id).eq("exam_id", attempt.exam_id).maybeSingle();
    if (!question) return NextResponse.json({ error: "السؤال غير تابع لهذا الاختبار" }, { status: 400 });

    const { data: existing } = await supabase
      .from("student_answers").select("id")
      .eq("attempt_id", id).eq("question_id", question_id).maybeSingle();

    if (existing) {
      await supabase.from("student_answers")
        .update({ answer, answered_at: new Date().toISOString() }).eq("id", existing.id);
    } else {
      await supabase.from("student_answers").insert({
        attempt_id: id, question_id, teacher_id: attempt.teacher_id,
        answer, awarded_points: 0, answered_at: new Date().toISOString(),
      });
    }

    await supabase.from("exam_attempts")
      .update({ last_saved_at: new Date().toISOString(), last_activity_at: new Date().toISOString() })
      .eq("id", id);

    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
