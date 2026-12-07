import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { title, message } = await req.json();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "غير مسجل" }, { status: 401 });

  const { data: exam } = await supabase.from("exams").select("teacher_id, title").eq("id", id).single();
  if (!exam || exam.teacher_id !== user.id) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  // إرسال للطلاب المستهدفين (نماذج AI: يُظهر فقط كإشعار للمدرس — في الإنتاج: قناة realtime للطالب)
  const admin = createAdminClient();
  const { data, error } = await admin.from("notifications").insert({
    user_id: user.id,
    title: `رسالة لطلاب "${exam.title}"`,
    message: message || title,
    kind: "info",
    link: `/teacher/exams/${id}/monitoring`,
  }).select("id");

  if (error) {
    console.error("Failed to create exam broadcast notification:", error.code);
    return NextResponse.json({
      success: false,
      error: "تعذر إنشاء إشعار الرسالة",
      details: { stage: "notification_insert", code: error.code || "unknown" },
    }, { status: 500 });
  }

  return NextResponse.json({ success: true, recipients_notified: data?.length ?? 0 });
}
