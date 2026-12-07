import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { minutes } = await req.json();
  if (!minutes || minutes <= 0 || minutes > 120) return NextResponse.json({ error: "المدة غير صالحة (1-120)" }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "غير مسجل" }, { status: 401 });

  const { data: attempt } = await supabase.from("exam_attempts").select("*").eq("id", id).single();
  if (!attempt) return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  if (attempt.teacher_id !== user.id) return NextResponse.json({ error: "لا تملك هذه المحاولة" }, { status: 403 });
  if (attempt.status !== "in_progress") return NextResponse.json({ error: "المحاولة منتهية" }, { status: 400 });

  const currentExpires = attempt.expires_at ? new Date(attempt.expires_at) : new Date();
  const newExpires = new Date(currentExpires.getTime() + minutes * 60000);

  const { error } = await supabase.from("exam_attempts")
    .update({ expires_at: newExpires.toISOString() }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let notificationSent = false;
  try {
    const { error: notificationError } = await supabase.from("notifications").insert({
      user_id: attempt.teacher_id,
      title: "تمديد وقت",
      message: `تم تمديد وقت ${attempt.student_name} بمقدار ${minutes} دقيقة`,
      kind: "info", link: `/teacher/exams/${attempt.exam_id}/attempts/${id}`,
    });

    if (notificationError) {
      console.error("Failed to create attempt extension notification:", notificationError.message);
    } else {
      notificationSent = true;
    }
  } catch (notificationError) {
    console.error(
      "Failed to create attempt extension notification:",
      notificationError instanceof Error ? notificationError.message : "Unknown error",
    );
  }

  return NextResponse.json({
    success: true,
    new_expires_at: newExpires.toISOString(),
    notification: { sent: notificationSent },
    ...(notificationSent ? {} : { warning: "تم تمديد الوقت، لكن تعذر إرسال إشعار للمعلم." }),
  });
}
