import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasAttemptSession } from "@/lib/services/public-attempt-session";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { reason } = await req.json();
    const supabase = createAdminClient();
    const { data: attempt } = await supabase.from("exam_attempts")
      .select("id, student_name, teacher_id, exam_id, status")
      .eq("id", id).single();
    if (!attempt) return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
    if (!await hasAttemptSession(req, id))
      return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
    if (attempt.status !== "in_progress")
      return NextResponse.json({ error: "الاختبار مكتمل" }, { status: 400 });

    const { data: exam } = await supabase.from("exams").select("title").eq("id", attempt.exam_id).single();

    await supabase.from("notifications").insert({
      user_id: attempt.teacher_id,
      title: "طلب مساعدة من طالب",
      message: `${attempt.student_name} - ${reason} - ${exam?.title || "اختبار"}`,
      kind: "warning",
      link: `/teacher/exams/${attempt.exam_id}/attempts`,
    });

    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
