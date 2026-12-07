import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, category, rating, message, page_url } = body;

    if (!message || message.trim().length < 3) {
      return NextResponse.json({ error: "الملاحظة قصيرة جداً" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error } = await admin.from("feedback").insert({
      name: name?.trim() || null,
      email: email?.trim() || null,
      category: category || "general",
      rating: rating ? Number(rating) : null,
      message: message.trim(),
      page_url: page_url || null,
      user_agent: req.headers.get("user-agent") || null,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { data: admins } = await admin.from("profiles").select("id").eq("role", "platform_admin");
    if (admins && admins.length > 0) {
      await admin.from("notifications").insert(
        admins.map((a) => ({
          user_id: a.id,
          title: "ملاحظة جديدة من المستخدمين",
          message: `${name || "زائر"}: ${message.slice(0, 100)}${message.length > 100 ? "..." : ""}`,
          kind: "info",
          link: "/admin/feedback",
        }))
      );
    }

    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
