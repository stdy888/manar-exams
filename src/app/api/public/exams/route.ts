import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const { data, error } = await createAdminClient()
    .from("exams")
    .select("id, title, description, duration_minutes")
    .eq("status", "published")
    .is("share_token", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to load public exams:", error.message);
    return NextResponse.json({ error: "تعذر تحميل الاختبارات حالياً" }, { status: 500 });
  }

  return NextResponse.json({ exams: data ?? [] });
}
