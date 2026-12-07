import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { message } = await req.json();
  if (!message) return NextResponse.json({ error: "الرسالة مطلوبة" }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "غير مسجل" }, { status: 401 });

  const { data: attempt } = await supabase.from("exam_attempts").select("*").eq("id", id).single();
  if (!attempt) return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  if (attempt.teacher_id !== user.id) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  return NextResponse.json({
    error: "المراسلة داخل المنصة غير متاحة للطلاب حاليًا؛ لم تُرسل الرسالة",
  }, { status: 501 });
}
