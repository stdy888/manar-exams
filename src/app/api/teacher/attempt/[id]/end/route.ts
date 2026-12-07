import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "غير مسجل" }, { status: 401 });

  const { data: attempt } = await supabase.from("exam_attempts").select("*").eq("id", id).single();
  if (!attempt) return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  if (attempt.teacher_id !== user.id) return NextResponse.json({ error: "لا تملك هذه المحاولة" }, { status: 403 });

  // تصحيح آلي
  const admin = createAdminClient();
  const { data: questions } = await admin.from("questions").select("*").eq("exam_id", attempt.exam_id);
  const { data: answers } = await admin.from("student_answers").select("*").eq("attempt_id", id);

  let totalScore = 0;
  for (const q of (questions ?? [])) {
    const ans = (answers ?? []).find((a: any) => a.question_id === q.id);
    if (!ans) continue;
    let isCorrect = false, awarded = 0;
    if (q.question_type === "mcq") { isCorrect = ans.answer === q.correct_answer?.optionId; awarded = isCorrect ? Number(q.points) : 0; }
    else if (q.question_type === "truefalse") { isCorrect = ans.answer === q.correct_answer?.bool; awarded = isCorrect ? Number(q.points) : 0; }
    else if (q.question_type === "numeric") {
      const num = Number(ans.answer); const cv = Number(q.correct_answer?.value || 0); const tol = Number(q.correct_answer?.tolerance || 0);
      isCorrect = Math.abs(num - cv) <= tol; awarded = isCorrect ? Number(q.points) : 0;
    } else if (q.question_type === "multi_answer") {
      const sel = ans.answer as string[] || []; const corr = q.correct_answer?.optionIds as string[] || [];
      isCorrect = sel.length === corr.length && sel.every((x: string) => corr.includes(x));
      awarded = isCorrect ? Number(q.points) : 0;
    }
    totalScore += awarded;
    await admin.from("student_answers").update({ is_correct: isCorrect, awarded_points: awarded }).eq("id", ans.id);
  }

  const { error } = await admin.from("exam_attempts").update({
    status: "graded", submitted_at: new Date().toISOString(),
    score: totalScore, submission_reason: "teacher_ended",
  }).eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, score: totalScore });
}
