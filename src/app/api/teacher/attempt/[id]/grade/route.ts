import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { answer_id, awarded_points, feedback } = await req.json();

    if (typeof awarded_points !== "number" || awarded_points < 0) {
      return NextResponse.json({ error: "درجة غير صالحة" }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "غير مسجل" }, { status: 401 });

    const { data: attempt } = await supabase
      .from("exam_attempts").select("teacher_id, exam_id").eq("id", id).single();
    if (!attempt || attempt.teacher_id !== user.id) {
      return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
    }

    const admin = createAdminClient();
    const { data: answer } = await admin
      .from("student_answers").select("*").eq("id", answer_id).eq("attempt_id", id).single();
    if (!answer) return NextResponse.json({ error: "الإجابة غير موجودة" }, { status: 404 });

    const { data: question } = await admin
      .from("questions").select("points").eq("id", answer.question_id).single();
    if (!question) return NextResponse.json({ error: "السؤال غير موجود" }, { status: 404 });

    if (awarded_points > Number(question.points)) {
      return NextResponse.json({ error: `الدرجة تتجاوز الحد (${question.points})` }, { status: 400 });
    }

    await admin.from("student_answers").update({
      awarded_points,
      is_correct: awarded_points === Number(question.points),
    }).eq("id", answer_id);

    // إعادة حساب الدرجة الإجمالية
    const { data: allAnswers } = await admin
      .from("student_answers").select("awarded_points").eq("attempt_id", id);
    const totalScore = (allAnswers ?? []).reduce((s, a) => s + Number(a.awarded_points || 0), 0);

    const { data: remaining } = await admin
      .from("student_answers").select("id").eq("attempt_id", id).is("is_correct", null);
    const newStatus = (remaining ?? []).length === 0 ? "graded" : "submitted";

    await admin.from("exam_attempts").update({
      score: totalScore,
      status: newStatus,
    }).eq("id", id);

    await admin.from("audit_logs").insert({
      actor_id: user.id,
      action: "manual_grade",
      entity_type: "student_answer",
      entity_id: answer_id,
      details: `awarded=${awarded_points} feedback=${feedback || ""}`,
      metadata: {},
    });

    return NextResponse.json({ success: true, total_score: totalScore });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
