import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createHash } from "crypto";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { code } = await req.json();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "غير مسجل" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (!profile || (profile.role !== "teacher" && profile.role !== "platform_admin"))
    return NextResponse.json({ error: "صلاحيات غير كافية" }, { status: 403 });

  const { data: exam } = await supabase.from("exams").select("teacher_id").eq("id", id).single();
  if (!exam || exam.teacher_id !== user.id)
    return NextResponse.json({ error: "لا تملك هذا الاختبار" }, { status: 403 });

  if (!code) {
    await supabase.from("exams").update({ access_code_hash: null }).eq("id", id);
    return NextResponse.json({ success: true });
  }

  const hash = createHash("sha256").update(code.trim()).digest("hex");
  await supabase.from("exams").update({ access_code_hash: hash }).eq("id", id);
  return NextResponse.json({ success: true });
}
