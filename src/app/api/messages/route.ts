import { NextRequest } from "next/server";
import { getRequestAuth, privateJson } from "@/lib/server/request-auth";

export async function GET(request: NextRequest) {
  const { auth, response } = await getRequestAuth(["platform_admin", "teacher"]);
  if (response) return response;

  if (request.nextUrl.searchParams.get("recipients") === "teachers") {
    if (auth.role !== "platform_admin") {
      return privateJson({ error: "صلاحيات غير كافية" }, { status: 403 });
    }
    const { data, error } = await auth.admin
      .from("profiles")
      .select("id, full_name")
      .eq("role", "teacher")
      .order("full_name", { ascending: true });
    if (error) return privateJson({ error: "تعذر تحميل قائمة المدرسين" }, { status: 500 });
    return privateJson({ recipients: data ?? [] });
  }

  const { data, error } = await auth.admin
    .from("notifications")
    .select("id, title, message, created_at")
    .eq("from_user_id", auth.user.id)
    .in("category", ["admin_message", "teacher_message"])
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return privateJson({ error: "تعذر تحميل الرسائل المرسلة" }, { status: 500 });
  return privateJson({ messages: (data ?? []).map((row) => ({ ...row, recipient_count: 1 })) });
}

export async function POST(request: NextRequest) {
  const { auth, response } = await getRequestAuth(["platform_admin", "teacher"]);
  if (response) return response;

  let body: {
    recipientIds?: unknown;
    title?: unknown;
    message?: unknown;
    category?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return privateJson({ error: "الطلب غير صالح" }, { status: 400 });
  }

  if (!Array.isArray(body.recipientIds) || body.recipientIds.length < 1 || body.recipientIds.length > 200 ||
    !body.recipientIds.every((id) => typeof id === "string" && id.length > 0)) {
    return privateJson({ error: "حدد مستلمين صالحين" }, { status: 400 });
  }
  const recipientIds = [...new Set(body.recipientIds)];
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (title.length < 2 || title.length > 120 || !message || message.length > 2000) {
    return privateJson({ error: "عنوان الرسالة أو محتواها غير صالح" }, { status: 400 });
  }

  const category = auth.role === "platform_admin" ? "admin_message" : "teacher_message";
  if (body.category !== category) {
    return privateJson({ error: "لا تملك صلاحية إرسال هذا النوع من الرسائل" }, { status: 403 });
  }
  if (auth.role === "teacher") {
    return privateJson({
      error: "إشعارات الطلاب غير مدعومة حاليًا لأن الطلاب لا يملكون حسابات دخول؛ لم تُرسل الرسالة",
    }, { status: 501 });
  }

  let verifiedRecipients: string[] = [];
  const { data, error: recipientError } = await auth.admin
    .from("profiles")
    .select("id")
    .in("id", recipientIds)
    .eq("role", "teacher");
  if (recipientError) return privateJson({ error: "تعذر التحقق من المستلمين" }, { status: 500 });
  verifiedRecipients = (data ?? []).map((row) => row.id);

  if (verifiedRecipients.length !== recipientIds.length) {
    return privateJson({ error: "تتضمن القائمة مستلمًا غير مصرح به" }, { status: 403 });
  }

  const { error } = await auth.admin.from("notifications").insert(
    verifiedRecipients.map((recipientId) => ({
      user_id: recipientId,
      from_user_id: auth.user.id,
      title,
      message,
      kind: "message",
      category,
      link: null,
    })),
  );

  if (error) return privateJson({ error: "تعذر إرسال الرسالة" }, { status: 500 });
  return privateJson({ success: true, recipientCount: verifiedRecipients.length }, { status: 201 });
}
