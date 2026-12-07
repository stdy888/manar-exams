import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  clearAttemptSessionCookie,
  hasAttemptSession,
} from "@/lib/services/public-attempt-session";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    const { data: attempt } = await supabase.from("exam_attempts")
      .select("id, exam_id, teacher_id, student_name, status, score")
      .eq("id", id).single();
    if (!attempt) return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
    if (!await hasAttemptSession(req, id))
      return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
    if (attempt.status !== "in_progress")
      return NextResponse.json({ success: true, score: Number(attempt.score || 0), already_submitted: true }, { status: 200 });

    const { data: questions } = await supabase.from("questions").select("*").eq("exam_id", attempt.exam_id);
    const { data: answers } = await supabase.from("student_answers").select("*").eq("attempt_id", id);

    type AnswerRow = { id: string; question_id: string; answer: unknown };
    const answerRows = (answers || []) as AnswerRow[];
    let totalScore = 0, needsManual = false;
    for (const q of questions || []) {
      const ans = answerRows.find((answer) => answer.question_id === q.id);
      const sa = ans?.answer;
      let isCorrect = false, awarded = 0;

      if (q.question_type === "mcq") { isCorrect = sa === q.correct_answer?.optionId; awarded = isCorrect ? Number(q.points) : 0; }
      else if (q.question_type === "truefalse") { isCorrect = sa === q.correct_answer?.bool; awarded = isCorrect ? Number(q.points) : 0; }
      else if (q.question_type === "numeric") {
        const num = Number(sa); const cv = Number(q.correct_answer?.value || 0); const tol = Number(q.correct_answer?.tolerance || 0);
        isCorrect = !isNaN(num) && Math.abs(num - cv) <= tol;
        awarded = isCorrect ? Number(q.points) : 0;
      }
      else if (q.question_type === "multi_answer") {
        const sel = (sa as string[]) || []; const corr = q.correct_answer?.optionIds as string[] || [];
        isCorrect = sel.length === corr.length && sel.every((x: string) => corr.includes(x));
        awarded = isCorrect ? Number(q.points) : 0;
      }
      else needsManual = true;

      totalScore += awarded;
      if (ans) await supabase.from("student_answers").update({ is_correct: isCorrect, awarded_points: awarded }).eq("id", ans.id);
    }

    const finalStatus = needsManual ? "submitted" : "graded";
    await supabase.from("exam_attempts").update({
      status: finalStatus, submitted_at: new Date().toISOString(),
      score: totalScore, submission_reason: "manual_submit",
    }).eq("id", id);

    await supabase.from("exam_events").insert({
      attempt_id: id, exam_id: attempt.exam_id, teacher_id: attempt.teacher_id,
      event_type: "submitted", event_data: { score: totalScore }, severity: "info",
    });

    const { data: exam } = await supabase.from("exams").select("title").eq("id", attempt.exam_id).single();
    await supabase.from("notifications").insert({
      user_id: attempt.teacher_id,
      title: "طالب سلّم الاختبار",
      message: `${attempt.student_name} سلّم "${exam?.title || "اختبار"}" بدرجة ${totalScore}`,
      kind: "success",
      link: `/teacher/exams/${attempt.exam_id}/attempts/${id}`,
    });

    const response = NextResponse.json({ success: true, score: totalScore });
    clearAttemptSessionCookie(response, id);
    return response;
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
