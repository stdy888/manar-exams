import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { privateJson } from "@/lib/server/request-auth";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;
const AUTH_PAGE_SIZE = 1000;
const AUTH_MAX_PAGES = 20;

async function authEmailExists(admin: ReturnType<typeof createAdminClient>, email: string) {
  for (let page = 1; page <= AUTH_MAX_PAGES; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: AUTH_PAGE_SIZE });
    if (error) throw new Error("تعذر التحقق من وجود حساب بهذا البريد");

    if (data.users.some((user) => user.email?.toLowerCase() === email)) return true;
    if (data.users.length < AUTH_PAGE_SIZE) return false;
  }

  throw new Error("تعذر إكمال التحقق من الحسابات؛ حاول لاحقًا");
}

export async function POST(request: NextRequest) {
  let body: { full_name?: unknown; email?: unknown; phone?: unknown };
  try {
    body = await request.json();
  } catch {
    return privateJson({ error: "الطلب غير صالح" }, { status: 400 });
  }

  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.replace(/[\s()-]/g, "") : "";

  if (fullName.length < 2 || fullName.length > 120) {
    return privateJson({ error: "أدخل الاسم الكامل (2 إلى 120 حرفًا)" }, { status: 400 });
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return privateJson({ error: "أدخل بريدًا إلكترونيًا صالحًا" }, { status: 400 });
  }
  if (!PHONE_PATTERN.test(phone)) {
    return privateJson({ error: "أدخل رقم واتساب بصيغة دولية مثل ‎+967…" }, { status: 400 });
  }

  const admin = createAdminClient();
  try {
    if (await authEmailExists(admin, email)) {
      return privateJson({ error: "يوجد حساب بهذا البريد الإلكتروني" }, { status: 409 });
    }

    const { data: duplicate, error: duplicateError } = await admin
      .from("teacher_requests")
      .select("id")
      .ilike("email", email)
      .in("review_status", ["pending", "reviewing", "processing", "approved"])
      .limit(1);

    if (duplicateError) return privateJson({ error: "تعذر التحقق من الطلبات السابقة" }, { status: 500 });
    if (duplicate?.length) {
      return privateJson({ error: "يوجد طلب سابق بهذا البريد الإلكتروني؛ تواصل مع الإدارة لتحديثه" }, { status: 409 });
    }

    const { data: registrationRequest, error } = await admin
      .from("teacher_requests")
      .insert({
        full_name: fullName,
        email,
        phone,
        status: "pending",
        review_status: "pending",
        whatsapp_status: "not_sent",
      })
      .select("id")
      .single();

    if (error) return privateJson({ error: "تعذر حفظ الطلب؛ حاول مرة أخرى لاحقًا" }, { status: 500 });

    const { data: owners, error: ownersError } = await admin
      .from("profiles")
      .select("id")
      .eq("role", "platform_admin");

    if (ownersError) return privateJson({ error: "حُفظ الطلب لكن تعذر إرسال إشعار الإدارة" }, { status: 503 });
    if (owners?.length) {
      const { error: notificationError } = await admin.from("notifications").insert(
        owners.map((owner) => ({
          user_id: owner.id,
          title: "طلب إنشاء حساب جديد",
          message: `${fullName} - ${email}`,
          kind: "info",
          link: "/admin/requests",
        })),
      );
      if (notificationError) {
        return privateJson({
          success: true,
          requestId: registrationRequest.id,
          warning: "تم حفظ الطلب، لكن تعذر إشعار المالك",
        }, { status: 201 });
      }
    }

    return privateJson({ success: true, requestId: registrationRequest.id }, { status: 201 });
  } catch (error) {
    return privateJson({
      error: error instanceof Error ? error.message : "تعذر التحقق من الحساب",
    }, { status: 503 });
  }
}
