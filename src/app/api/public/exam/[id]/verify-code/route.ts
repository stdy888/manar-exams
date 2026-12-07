import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createHash } from "crypto";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { code } = await req.json();
    if (!code) return NextResponse.json({ error: "الرمز مطلوب" }, { status: 400 });

    const supabase = createAdminClient();
    const { data: exam } = await supabase.from("exams").select("access_mode, access_code_hash").eq("id", id).single();

    if (!exam) return NextResponse.json({ error: "الاختبار غير موجود" }, { status: 404 });
    if (exam.access_mode !== "code") return NextResponse.json({ success: true });
    if (!exam.access_code_hash) return NextResponse.json({ success: true });

    const hash = createHash("sha256").update(code.trim()).digest("hex");
    if (hash !== exam.access_code_hash) return NextResponse.json({ error: "رمز الدخول غير صحيح" }, { status: 403 });

    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
