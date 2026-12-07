import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createHash } from "crypto";
import {
  createAttemptSessionToken,
  hashAttemptSessionToken,
  hasAttemptSession,
  setAttemptSessionCookie,
} from "@/lib/services/public-attempt-session";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { student_name, code, attempt_id, token } = await req.json();

    if (!student_name || student_name.trim().length < 2)
      return NextResponse.json({ error: "الاسم مطلوب (حرفان على الأقل)" }, { status: 400 });

    const name = student_name.trim();
    const supabase = createAdminClient();
    const { data: exam } = await supabase.from("exams").select("*").eq("id", id).single();
    if (!exam) return NextResponse.json({ error: "الاختبار غير موجود" }, { status: 404 });
    if (exam.share_token && exam.share_token !== token)
      return NextResponse.json({ error: "رابط الاختبار غير صالح أو منتهي" }, { status: 403 });
    if (exam.status === "closed" || exam.status === "archived")
      return NextResponse.json({ error: "الاختبار مغلق" }, { status: 403 });
    if (exam.status !== "published")
      return NextResponse.json({ error: "الاختبار غير متاح" }, { status: 403 });
    if (exam.stop_new_attempts)
      return NextResponse.json({ error: "تم إيقاف استقبال محاولات جديدة" }, { status: 403 });

    const now = new Date();
    if (exam.starts_at && new Date(exam.starts_at) > now) {
      const formatted = new Date(exam.starts_at).toLocaleString("ar-SA", { dateStyle: "long", timeStyle: "short" });
      return NextResponse.json({ error: `لم يبدأ الاختبار. البداية: ${formatted}` }, { status: 403 });
    }
    if (exam.ends_at && new Date(exam.ends_at) < now)
      return NextResponse.json({ error: "انتهى وقت الاختبار" }, { status: 403 });

    if (exam.access_mode === "code" && exam.access_code_hash) {
      if (!code) return NextResponse.json({ error: "رمز الدخول مطلوب" }, { status: 400 });
      const hash = createHash("sha256").update(code.trim()).digest("hex");
      if (hash !== exam.access_code_hash)
        return NextResponse.json({ error: "رمز الدخول غير صحيح" }, { status: 403 });
    }

    // ============ منع/إدارة التكرار ============
    const { data: existing } = await supabase.from("exam_attempts")
      .select("id, status, expires_at, teacher_id, exam_id")
      .eq("exam_id", id).eq("student_name", name).maybeSingle();

    if (existing) {
      // محاولة منتهية → رفض
      if (existing.status === "graded" || existing.status === "submitted")
        return NextResponse.json({ error: "أنهيت هذا الاختبار مسبقاً" }, { status: 409 });

      // جارية → استئناف
      if (existing.status === "in_progress") {
        if (typeof attempt_id !== "string" || attempt_id !== existing.id ||
          !await hasAttemptSession(req, existing.id))
          return NextResponse.json({ error: "لا يمكن استئناف المحاولة بالاسم فقط. افتح الاختبار من الجلسة السابقة." }, { status: 409 });

        const isExpired = existing.expires_at && new Date(existing.expires_at) < now;
        
        if (isExpired) {
          // انتهى وقتها → أغلقها واسمح بمحاولة جديدة إن كان مسموحاً
          await supabase.from("exam_attempts").update({
            status: "graded",
            submitted_at: new Date().toISOString(),
            submission_reason: "auto_expired",
          }).eq("id", existing.id);
        } else {
          // استئناف المحاولة الحالية
          const { data: questions } = await supabase.from("questions")
            .select("id, question_type, content, points, position, is_required, time_limit_seconds")
            .eq("exam_id", id).order("position");
          
          const { data: answers } = await supabase.from("student_answers")
            .select("question_id, answer").eq("attempt_id", existing.id);
          
          const { data: settings } = await supabase.from("exam_settings")
            .select("*").eq("exam_id", id).single();

          await supabase.from("exam_events").insert({
            attempt_id: existing.id, exam_id: id, teacher_id: exam.teacher_id,
            event_type: "resumed", event_data: { user_agent: req.headers.get("user-agent") },
            severity: "info",
          });

          return NextResponse.json({
            attempt: { id: existing.id, expires_at: existing.expires_at },
            questions: questions || [],
            answers: answers || [],
            settings: settings || {},
            resumed: true,
          });
        }
      }
    }

    // ============ إنشاء محاولة جديدة ============
    const { count } = await supabase.from("exam_attempts")
      .select("*", { count: "exact", head: true }).eq("exam_id", id);
    if (count != null && count >= exam.max_attempts)
      return NextResponse.json({ error: "تم استنفاد المقاعد" }, { status: 403 });

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + (exam.duration_minutes || 30) * 60 * 1000);
    const fingerprint = createHash("sha256")
      .update((req.headers.get("user-agent") || "") + (req.headers.get("accept-language") || ""))
      .digest("hex").slice(0, 16);
    const attemptSessionToken = createAttemptSessionToken();

    const { data: knownStudent } = await supabase.from("students")
      .select("id").eq("teacher_id", exam.teacher_id).ilike("full_name", name).maybeSingle();

    const { data: attempt, error: aErr } = await supabase.from("exam_attempts").insert({
      exam_id: id, teacher_id: exam.teacher_id,
      student_id: knownStudent?.id || null,
      student_name: name, attempt_number: (count || 0) + 1,
      status: "in_progress", started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(), total_points: exam.total_points,
      client_metadata: { ua: req.headers.get("user-agent") || "" },
      device_fingerprint: fingerprint,
    }).select("id, expires_at, status").single();

    if (aErr) return NextResponse.json({ error: aErr.message }, { status: 500 });

    const { error: sessionError } = await supabase.from("attempt_sessions").insert({
      attempt_id: attempt.id,
      session_token_hash: hashAttemptSessionToken(attemptSessionToken),
      user_agent: req.headers.get("user-agent") || "",
    });
    if (sessionError)
      return NextResponse.json({ error: "تعذر إنشاء جلسة آمنة للمحاولة" }, { status: 500 });

    await supabase.from("exam_events").insert({
      attempt_id: attempt.id, exam_id: id, teacher_id: exam.teacher_id,
      event_type: "started", event_data: { user_agent: req.headers.get("user-agent") }, severity: "info",
    });

    await supabase.from("notifications").insert({
      user_id: exam.teacher_id,
      title: "طالب بدأ اختبارك",
      message: `${name} بدأ "${exam.title}"`,
      kind: "exam", link: `/teacher/exams/${id}/monitoring`,
    });

    const { data: questions } = await supabase.from("questions")
      .select("id, question_type, content, points, position, is_required, time_limit_seconds")
      .eq("exam_id", id).order("position");

    const { data: settings } = await supabase.from("exam_settings")
      .select("*").eq("exam_id", id).single();

    const response = NextResponse.json({
      attempt, questions: questions || [],
      answers: [], settings: settings || {},
      resumed: false,
    });
    setAttemptSessionCookie(response, attempt.id, attemptSessionToken, attempt.expires_at);
    return response;
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
