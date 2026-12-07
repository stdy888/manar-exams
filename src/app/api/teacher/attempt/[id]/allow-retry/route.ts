import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "غير مسجل" }, { status: 401 });

  const { data: attempt } = await supabase.from("exam_attempts").select("*").eq("id", id).single();
  if (!attempt) return NextResponse.json({ error: "غير موجودة" }, { status: 404 });
  if (attempt.teacher_id !== user.id) return NextResponse.json({ error: "لا تملك هذه المحاولة" }, { status: 403 });

  // حذف الإجابات وإعادة الحالة
  await supabase.from("student_answers").delete().eq("attempt_id", id);
  const { error } = await supabase.from("exam_attempts").update({
    status: "in_progress", score: null, submitted_at: null,
    expires_at: new Date(Date.now() + 30 * 60000).toISOString(),
    submission_reason: "retry_allowed",
  }).eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
