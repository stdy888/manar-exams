import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const userSupabase = await createClient();
    const { data: { user } } = await userSupabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "غير مسجل" }, { status: 401 });

    const { data: profile } = await userSupabase.from("profiles").select("role").eq("id", user.id).single();
    if (!profile || profile.role !== "platform_admin") return NextResponse.json({ error: "صلاحيات غير كافية" }, { status: 403 });

    const { email, password, full_name, expires_at } = await req.json();

    const admin = createAdminClient();
    const { data: authUser, error: authErr } = await admin.auth.admin.createUser({
      email: email.trim(), password, email_confirm: true, user_metadata: { full_name: full_name.trim() },
    });

    if (authErr) return NextResponse.json({ error: authErr.message }, { status: 400 });
    if (!authUser.user) return NextResponse.json({ error: "تعذر إنشاء حساب المصادقة" }, { status: 500 });

    const { error: profileErr } = await admin.from("profiles").upsert({
      id: authUser.user.id, full_name: full_name.trim(), role: "teacher",
      expires_at: expires_at ? new Date(expires_at).toISOString() : null,
    });

    if (profileErr) {
      const { error: rollbackError } = await admin.auth.admin.deleteUser(authUser.user.id);
      if (rollbackError) {
        console.error("Failed to roll back Auth user after profile upsert failure:", {
          userId: authUser.user.id,
          code: rollbackError.code,
        });
        return NextResponse.json({
          error: "تعذر إنشاء ملف المعلم وحذف حساب المصادقة الجزئي؛ يلزم تدخل إداري",
        }, { status: 500 });
      }
      return NextResponse.json({ error: "تعذر إنشاء ملف المعلم؛ أُلغي حساب المصادقة الجزئي" }, { status: 500 });
    }
    return NextResponse.json({ success: true, user: { id: authUser.user.id, email: email.trim(), full_name: full_name.trim() } });
  } catch {
    return NextResponse.json({ error: "حدث خطأ أثناء إنشاء حساب المعلم" }, { status: 500 });
  }
}
