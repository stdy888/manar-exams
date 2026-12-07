import { NextRequest } from "next/server";
import { getRequestAuth, privateJson } from "@/lib/server/request-auth";
import { approveAccountRequest, sendAccountSetupMessage } from "@/lib/server/account-requests";

const OWNER_ROLE = ["platform_admin"] as const;

function getWhatsAppMessage(status: string): string {
  switch (status) {
    case "sent":
      return "أكد مزود واتساب قبول الرسالة؛ وهذا لا يثبت وصولها إلى هاتف المستلم.";
    case "sent_status_unavailable":
      return "أكد المزود قبول الرسالة، لكن تعذر حفظ حالتها؛ لا تعاود الإرسال قبل مراجعة الطلب.";
    case "failed":
      return "فشل إرسال رابط الإعداد؛ راجع إعدادات واتساب ثم أعد المحاولة.";
    case "unknown":
      return "نتيجة الإرسال غير مؤكدة؛ لا تعاود الإرسال لتجنب تكرار الرسالة.";
    case "status_unavailable":
      return "تعذر التحقق من حالة الإرسال؛ راجع الطلب قبل إعادة المحاولة.";
    case "not_configured":
      return "لم يُرسل رابط الإعداد لأن تكامل واتساب غير مُعدّ أو بيانات الاتصال ناقصة.";
    case "sending":
      return "إرسال الرسالة قيد المعالجة؛ تحقق من الحالة قبل إعادة المحاولة.";
    default:
      return "لم يتم تأكيد إرسال رابط الإعداد.";
  }
}

export async function GET() {
  const { auth, response } = await getRequestAuth(OWNER_ROLE);
  if (response) return response;

  const { data, error } = await auth.admin
    .from("teacher_requests")
    .select("id, full_name, email, phone, status, review_status, admin_note, created_at, reviewed_at, processed_user_id, processing_started_at, whatsapp_status, whatsapp_message_id")
    .order("created_at", { ascending: false });

  if (error) return privateJson({ error: "تعذر تحميل الطلبات" }, { status: 500 });
  return privateJson({ requests: data ?? [] });
}

export async function PATCH(request: NextRequest) {
  const { auth, response } = await getRequestAuth(OWNER_ROLE);
  if (response) return response;

  let body: { id?: unknown; action?: unknown; note?: unknown };
  try {
    body = await request.json();
  } catch {
    return privateJson({ error: "الطلب غير صالح" }, { status: 400 });
  }

  if (typeof body.id !== "string" || !body.id || typeof body.action !== "string") {
    return privateJson({ error: "بيانات الطلب غير مكتملة" }, { status: 400 });
  }

  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > 2000) return privateJson({ error: "الملاحظة الإدارية طويلة جدًا" }, { status: 400 });

  const { data: existing, error: fetchError } = await auth.admin
    .from("teacher_requests")
    .select("id, full_name, email, phone, status, review_status, admin_note, processed_user_id, processing_token, processing_started_at")
    .eq("id", body.id)
    .maybeSingle();

  if (fetchError) return privateJson({ error: "تعذر تحميل الطلب" }, { status: 500 });
  if (!existing) return privateJson({ error: "الطلب غير موجود" }, { status: 404 });

  if (body.action === "note") {
    const { data, error } = await auth.admin
      .from("teacher_requests")
      .update({ admin_note: note })
      .eq("id", existing.id)
      .select("id, review_status");
    if (error) return privateJson({ error: "تعذر حفظ الملاحظة" }, { status: 500 });
    if (!data?.length) return privateJson({ error: "الطلب غير موجود" }, { status: 404 });
    return privateJson({ success: true, review_status: data[0].review_status });
  }

  if (body.action === "review") {
    if (existing.status === "approved" || existing.status === "rejected" ||
      existing.review_status === "approved" || existing.review_status === "rejected") {
      return privateJson({ error: "لا يمكن إعادة فتح طلب تمت معالجته" }, { status: 409 });
    }
    const staleProcessing = existing.review_status === "processing" &&
      existing.processing_token && existing.processing_started_at &&
      Date.now() - new Date(existing.processing_started_at).getTime() > 10 * 60 * 1000;
    if (existing.processing_token && !staleProcessing) {
      return privateJson({ error: "الطلب ما زال قيد المعالجة؛ حدّث الصفحة وحاول بعد اكتمالها" }, { status: 409 });
    }

    let updateQuery = auth.admin
      .from("teacher_requests")
      .update({
        status: "pending",
        review_status: "reviewing",
        admin_note: note || existing.admin_note,
        processing_token: null,
        processing_started_at: null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .eq("review_status", existing.review_status);
    updateQuery = existing.processing_token
      ? updateQuery.eq("processing_token", existing.processing_token)
      : updateQuery.is("processing_token", null);
    const { data, error } = await updateQuery.select("id");
    if (error) return privateJson({ error: "تعذر تحديث حالة الطلب" }, { status: 500 });
    if (!data?.length) return privateJson({ error: "تغيرت حالة الطلب؛ حدّث الصفحة" }, { status: 409 });
    return privateJson({ success: true, review_status: "reviewing" });
  }

  if (body.action === "reject") {
    if (existing.status === "approved" || existing.review_status === "approved" ||
      existing.processed_user_id) {
      return privateJson({ error: "لا يمكن رفض طلب أُنشئ له حساب بالفعل" }, { status: 409 });
    }
    if (existing.status === "rejected" || existing.review_status === "rejected") {
      return privateJson({ error: "الطلب مرفوض مسبقًا" }, { status: 409 });
    }
    const staleProcessing = existing.review_status === "processing" &&
      existing.processing_token && existing.processing_started_at &&
      Date.now() - new Date(existing.processing_started_at).getTime() > 10 * 60 * 1000;
    if (existing.processing_token && !staleProcessing) {
      return privateJson({ error: "الطلب ما زال قيد المعالجة؛ لا يمكن رفضه الآن" }, { status: 409 });
    }

    let rejectQuery = auth.admin
      .from("teacher_requests")
      .update({
        status: "rejected",
        review_status: "rejected",
        admin_note: note || existing.admin_note,
        processing_token: null,
        processing_started_at: null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .eq("review_status", existing.review_status);
    rejectQuery = existing.processing_token
      ? rejectQuery.eq("processing_token", existing.processing_token)
      : rejectQuery.is("processing_token", null);
    const { data, error } = await rejectQuery.select("id");
    if (error) return privateJson({ error: "تعذر رفض الطلب" }, { status: 500 });
    if (!data?.length) return privateJson({ error: "تمت معالجة الطلب مسبقًا" }, { status: 409 });
    return privateJson({ success: true, status: "rejected", review_status: "rejected" });
  }

  if (body.action === "approve") {
    if (note && note !== existing.admin_note) {
      const { error: noteError } = await auth.admin
        .from("teacher_requests")
        .update({ admin_note: note })
        .eq("id", existing.id);
      if (noteError) return privateJson({ error: "تعذر حفظ الملاحظة الإدارية" }, { status: 500 });
    }
    const result = await approveAccountRequest(auth.admin, existing);
    if (!result.success) return privateJson({ error: result.error }, { status: result.status });

    let whatsappStatus = result.whatsappStatus;
    if (result.approvedNow || result.whatsappStatus === "retryable") {
      whatsappStatus = await sendAccountSetupMessage(auth.admin, {
        requestId: existing.id,
        fullName: existing.full_name,
        email: existing.email,
        phone: existing.phone,
      });
    }
    const finalWhatsAppStatus = whatsappStatus || "unknown";
    const nextSteps = finalWhatsAppStatus === "sent"
      ? [
          "تواصل مع مقدم الطلب عبر رقم واتساب المسجل للتأكد من استلام الرابط.",
          "اطلب منه إعداد كلمة مرور جديدة وعدم مشاركة الرابط.",
        ]
      : [
          "راجع حالة واتساب وإعدادات التكامل قبل إعادة إرسال الرابط.",
          "لا تكرر الموافقة؛ الطلب والحساب مرتبطان بالفعل.",
        ];

    return privateJson({
      success: true,
      request_id: existing.id,
      approved_now: result.approvedNow,
      user: result.user,
      whatsapp: {
        status: finalWhatsAppStatus,
        message: getWhatsAppMessage(finalWhatsAppStatus),
      },
      next_steps: nextSteps,
    });
  }

  if (body.action === "retry_whatsapp") {
    if (existing.review_status !== "approved" || !existing.processed_user_id) {
      return privateJson({ error: "لا يمكن إرسال بيانات الدخول قبل إنشاء الحساب" }, { status: 409 });
    }
    const whatsappStatus = await sendAccountSetupMessage(auth.admin, {
      requestId: existing.id,
      fullName: existing.full_name,
      email: existing.email,
      phone: existing.phone,
    });
    return privateJson({ success: whatsappStatus === "sent", whatsappStatus });
  }

  return privateJson({ error: "الإجراء غير معروف" }, { status: 400 });
}
