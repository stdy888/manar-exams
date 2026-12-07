import { NextRequest, NextResponse } from "next/server";
import { getRequestAuth, privateJson } from "@/lib/server/request-auth";

export async function GET(request: NextRequest) {
  const { auth, response } = await getRequestAuth();
  if (response) return response;

  const rawLimit = Number(request.nextUrl.searchParams.get("limit") || 50);
  if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 50) {
    return privateJson({ error: "عدد الإشعارات غير صالح" }, { status: 400 });
  }

  const { count, error: countError } = await auth.admin
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", auth.user.id)
    .eq("read", false);

  if (countError) return privateJson({ error: "تعذر تحميل الإشعارات" }, { status: 500 });
  if (request.nextUrl.searchParams.get("countOnly") === "1") {
    return privateJson({ unreadCount: count ?? 0 });
  }

  const { data, error } = await auth.admin
    .from("notifications")
    .select("id, user_id, title, message, kind, read, link, created_at")
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false })
    .limit(rawLimit);

  if (error) return privateJson({ error: "تعذر تحميل الإشعارات" }, { status: 500 });

  return privateJson({ notifications: data ?? [], unreadCount: count ?? 0 });
}

export async function PATCH(request: NextRequest) {
  const { auth, response } = await getRequestAuth();
  if (response) return response;

  let body: { id?: unknown; all?: unknown };
  try {
    body = await request.json();
  } catch {
    return privateJson({ error: "الطلب غير صالح" }, { status: 400 });
  }

  let query = auth.admin.from("notifications").update({ read: true }).eq("user_id", auth.user.id);
  if (body.all === true) {
    query = query.eq("read", false);
  } else if (typeof body.id === "string" && body.id.length > 0) {
    query = query.eq("id", body.id);
  } else {
    return privateJson({ error: "حدد إشعارًا صالحًا" }, { status: 400 });
  }

  const { data, error } = await query.select("id");
  if (error) return privateJson({ error: "تعذر تحديث الإشعارات" }, { status: 500 });
  if (body.all !== true && data?.length !== 1) {
    return privateJson({ error: "الإشعار غير موجود" }, { status: 404 });
  }

  return privateJson({ success: true });
}

export async function POST() {
  return NextResponse.json({ error: "الطريقة غير مدعومة" }, { status: 405 });
}
