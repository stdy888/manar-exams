import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

interface AccountRequest {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  status: string;
  review_status: string;
  admin_note: string | null;
  processed_user_id: string | null;
  processing_token: string | null;
  processing_started_at: string | null;
}

type ApprovalResult =
  | {
      success: true;
      approvedNow: boolean;
      user: { id: string; email: string };
      whatsappStatus: string | null;
    }
  | { success: false; status: number; error: string };

const PROCESSING_LOCK_MS = 10 * 60 * 1000;

function logApprovalStep(
  requestId: string,
  step: string,
  outcome: "started" | "succeeded" | "failed",
  details?: { code?: string; userId?: string },
) {
  const entry = { requestId, step, outcome, ...details };
  if (outcome === "failed") {
    console.error("Account request approval:", entry);
  } else {
    console.info("Account request approval:", entry);
  }
}

async function findExistingRequestUser(
  admin: SupabaseClient,
  requestId: string,
  email: string,
) {
  const perPage = 1000;
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) {
      logApprovalStep(requestId, "find_existing_auth_user", "failed", { code: error.code });
      throw new Error("تعذر استعادة حالة إنشاء الحساب بأمان");
    }

    const match = data.users.find((user) =>
      user.email?.toLowerCase() === email &&
      user.app_metadata?.registration_request_id === requestId,
    );
    if (match) return match;
    if (data.users.length < perPage) return null;
  }
  throw new Error("تعذر إكمال التحقق من الحسابات؛ أعد المحاولة لاحقًا");
}

async function restoreRequestToPending(
  admin: SupabaseClient,
  requestId: string,
  lockToken: string,
): Promise<boolean> {
  const { data, error } = await admin.from("teacher_requests")
    .update({
      status: "pending",
      review_status: "pending",
      processing_token: null,
      processing_started_at: null,
    })
    .eq("id", requestId)
    .eq("processing_token", lockToken)
    .select("id")
    .maybeSingle();

  if (error) {
    logApprovalStep(requestId, "restore_request_pending", "failed", { code: error.code });
    return false;
  }
  if (data) {
    logApprovalStep(requestId, "restore_request_pending", "succeeded");
    return true;
  }

  const { data: current, error: readError } = await admin.from("teacher_requests")
    .select("status, review_status, processing_token")
    .eq("id", requestId)
    .maybeSingle();
  if (readError) {
    logApprovalStep(requestId, "verify_request_pending", "failed", { code: readError.code });
    return false;
  }
  const isPending = current?.status === "pending" &&
    current.review_status === "pending" &&
    current.processing_token === null;
  logApprovalStep(
    requestId,
    "verify_request_pending",
    isPending ? "succeeded" : "failed",
  );
  return isPending;
}

async function activateTeacherProfile(
  admin: SupabaseClient,
  requestId: string,
  userId: string,
): Promise<boolean> {
  logApprovalStep(requestId, "activate_teacher_profile", "started", { userId });
  const { data, error } = await admin.from("profiles")
    .update({ role: "teacher" })
    .eq("id", userId)
    .eq("role", "pending_teacher_setup")
    .select("id")
    .maybeSingle();

  if (error) {
    logApprovalStep(requestId, "activate_teacher_profile", "failed", { code: error.code, userId });
    return false;
  }
  if (data) {
    logApprovalStep(requestId, "activate_teacher_profile", "succeeded", { userId });
    return true;
  }

  const { data: profile, error: profileError } = await admin.from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (profileError) {
    logApprovalStep(requestId, "verify_teacher_profile", "failed", { code: profileError.code, userId });
    return false;
  }
  const isActive = profile?.role === "teacher";
  logApprovalStep(
    requestId,
    "verify_teacher_profile",
    isActive ? "succeeded" : "failed",
    { userId },
  );
  return isActive;
}

export async function approveAccountRequest(
  admin: SupabaseClient,
  request: AccountRequest,
): Promise<ApprovalResult> {
  if (request.status === "rejected" || request.review_status === "rejected") {
    return { success: false, status: 409, error: "لا يمكن قبول طلب مرفوض" };
  }

  if ((request.status === "approved" || request.review_status === "approved") &&
    request.processed_user_id) {
    logApprovalStep(request.id, "already_approved", "started", { userId: request.processed_user_id });
    const active = await activateTeacherProfile(admin, request.id, request.processed_user_id);
    if (!active) {
      return {
        success: false,
        status: 500,
        error: "الطلب مقبول والحساب موجود، لكن تعذر تفعيل دور المعلم؛ بقي الحساب غير مفعّل",
      };
    }
    return {
      success: true,
      approvedNow: false,
      user: { id: request.processed_user_id, email: request.email },
      whatsappStatus: "retryable",
    };
  }
  if (request.status === "approved" || request.review_status === "approved") {
    return { success: false, status: 409, error: "حالة الطلب غير مكتملة؛ راجعها قبل إعادة الموافقة" };
  }

  logApprovalStep(request.id, "claim_request", "started");
  const lockToken = randomUUID();
  let claimQuery = admin.from("teacher_requests")
    .update({
      status: "processing",
      review_status: "processing",
      processing_token: lockToken,
      processing_started_at: new Date().toISOString(),
    })
    .eq("id", request.id);

  if (request.processing_token) {
    const startedAt = request.processing_started_at
      ? Date.parse(request.processing_started_at)
      : Number.NaN;
    if (!Number.isFinite(startedAt) || Date.now() - startedAt < PROCESSING_LOCK_MS ||
      request.review_status !== "processing") {
      logApprovalStep(request.id, "claim_request", "failed");
      return { success: false, status: 409, error: "الطلب ما زال قيد المعالجة؛ أعد المحاولة بعد انتهاء المهلة" };
    }
    claimQuery = claimQuery
      .eq("processing_token", request.processing_token)
      .eq("review_status", "processing");
  } else {
    claimQuery = claimQuery
      .in("review_status", ["pending", "reviewing", "processing"])
      .is("processing_token", null);
  }

  const { data: claimed, error: lockError } = await claimQuery.select("id");
  if (lockError) return { success: false, status: 500, error: "تعذر بدء معالجة الطلب" };
  if (!claimed?.length) {
    logApprovalStep(request.id, "claim_request", "failed");
    return { success: false, status: 409, error: "تغيرت حالة الطلب؛ حدّث الصفحة قبل إعادة المحاولة" };
  }
  logApprovalStep(request.id, "claim_request", "succeeded");

  let authUserId: string | null = null;
  let createdAuthUser = false;
  let requestApproved = false;
  try {
    logApprovalStep(request.id, "find_existing_auth_user", "started");
    let authUser = await findExistingRequestUser(admin, request.id, request.email);
    logApprovalStep(request.id, "find_existing_auth_user", "succeeded");
    if (!authUser) {
      logApprovalStep(request.id, "create_auth_user", "started");
      const { data, error } = await admin.auth.admin.createUser({
        email: request.email,
        password: randomBytes(48).toString("base64url"),
        email_confirm: true,
        user_metadata: {
          full_name: request.full_name,
          registration_request_id: request.id,
        },
        app_metadata: {
          role: "teacher",
          registration_request_id: request.id,
        },
      });
      if (error) {
        logApprovalStep(request.id, "create_auth_user", "failed", { code: error.code });
        const restored = await restoreRequestToPending(admin, request.id, lockToken);
        return {
          success: false,
          status: restored ? 409 : 500,
          error: restored
            ? "تعذر إنشاء حساب المصادقة؛ أُعيد الطلب إلى حالة الانتظار"
            : "تعذر إنشاء حساب المصادقة أو إعادة الطلب إلى الانتظار؛ راجع حالته قبل المحاولة مجددًا",
        };
      }
      if (!data.user) {
        logApprovalStep(request.id, "create_auth_user", "failed");
        const restored = await restoreRequestToPending(admin, request.id, lockToken);
        return {
          success: false,
          status: 500,
          error: restored
            ? "لم يُرجع نظام المصادقة حسابًا؛ أُعيد الطلب إلى حالة الانتظار"
            : "لم يُرجع نظام المصادقة حسابًا وتعذر تحرير الطلب؛ راجع حالته",
        };
      }
      authUser = data.user;
      authUserId = authUser.id;
      createdAuthUser = true;
      logApprovalStep(request.id, "create_auth_user", "succeeded", { userId: authUser.id });
    } else {
      authUserId = authUser.id;
    }

    if (authUser.app_metadata?.registration_request_id !== request.id) {
      const restored = await restoreRequestToPending(admin, request.id, lockToken);
      return {
        success: false,
        status: restored ? 409 : 500,
        error: restored
          ? "البريد مرتبط بحساب آخر ولا يمكن ربطه بهذا الطلب"
          : "الحساب لا يطابق الطلب وتعذر تحرير قفله؛ راجع الحالة",
      };
    }

    logApprovalStep(request.id, "upsert_pending_profile", "started", { userId: authUser.id });
    const { error: profileError } = await admin.from("profiles").upsert({
      id: authUser.id,
      full_name: request.full_name,
      role: "pending_teacher_setup",
    });

    if (profileError) {
      logApprovalStep(request.id, "upsert_pending_profile", "failed", {
        code: profileError.code,
        userId: authUser.id,
      });
      const { error: deleteError } = await admin.auth.admin.deleteUser(authUser.id);
      if (deleteError) {
        logApprovalStep(request.id, "delete_partial_auth_user", "failed", {
          code: deleteError.code,
          userId: authUser.id,
        });
      } else {
        logApprovalStep(request.id, "delete_partial_auth_user", "succeeded", { userId: authUser.id });
      }
      const restored = await restoreRequestToPending(admin, request.id, lockToken);
      return {
        success: false,
        status: 500,
        error: deleteError
          ? "تعذر إعداد ملف المعلم وحذف حساب المصادقة الجزئي؛ يلزم تدخل إداري"
          : restored
            ? "تعذر إعداد ملف المعلم؛ حُذف حساب المصادقة الجزئي وأُعيد الطلب للانتظار"
            : "تعذر إعداد ملف المعلم وحُذف الحساب، لكن تعذر إعادة الطلب للانتظار",
      };
    }
    logApprovalStep(request.id, "upsert_pending_profile", "succeeded", { userId: authUser.id });

    logApprovalStep(request.id, "mark_request_approved", "started", { userId: authUser.id });
    const { data: completedRequest, error: requestError } = await admin
      .from("teacher_requests")
      .update({
        status: "approved",
        review_status: "approved",
        processed_user_id: authUser.id,
        processing_token: null,
        processing_started_at: null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", request.id)
      .eq("processing_token", lockToken)
      .select("id");

    if (requestError) {
      logApprovalStep(request.id, "mark_request_approved", "failed", {
        code: requestError.code,
        userId: authUser.id,
      });
      const restored = await restoreRequestToPending(admin, request.id, lockToken);
      return {
        success: false,
        status: 500,
        error: restored
          ? "أُنشئ الحساب غير المفعّل، لكن تعذر تثبيت الموافقة؛ أُعيد الطلب للانتظار"
          : "أُنشئ الحساب غير المفعّل وتعذر تحديد الحالة النهائية للطلب؛ لا تكرر الموافقة قبل مراجعة حالته",
      };
    }
    if (!completedRequest?.length) {
      logApprovalStep(request.id, "mark_request_approved", "failed", { userId: authUser.id });
      const restored = await restoreRequestToPending(admin, request.id, lockToken);
      return {
        success: false,
        status: 409,
        error: restored
          ? "تغيرت حالة الطلب؛ أُعيد إلى الانتظار والحساب غير مفعّل"
          : "تغيرت حالة الطلب وتعذر تأكيد حالته؛ تحقق منها قبل أي إجراء إضافي",
      };
    }
    requestApproved = true;
    logApprovalStep(request.id, "mark_request_approved", "succeeded", { userId: authUser.id });

    const activated = await activateTeacherProfile(admin, request.id, authUser.id);
    if (!activated) {
      return {
        success: false,
        status: 500,
        error: "تمت الموافقة، لكن تعذر تفعيل ملف المعلم؛ بقي الحساب بدور الإعداد غير المفعّل",
      };
    }

    return {
      success: true,
      approvedNow: true,
      user: { id: authUser.id, email: request.email },
      whatsappStatus: "not_sent",
    };
  } catch {
    logApprovalStep(request.id, "unexpected_failure", "failed", { userId: authUserId || undefined });
    if (createdAuthUser && authUserId && !requestApproved) {
      const { error: deleteError } = await admin.auth.admin.deleteUser(authUserId);
      logApprovalStep(
        request.id,
        "delete_partial_auth_user",
        deleteError ? "failed" : "succeeded",
        { code: deleteError?.code, userId: authUserId },
      );
    }
    const restored = await restoreRequestToPending(admin, request.id, lockToken);
    return {
      success: false,
      status: 503,
      error: restored
        ? "حدث خطأ غير متوقع؛ أُعيد الطلب إلى حالة الانتظار"
        : "حدث خطأ غير متوقع وتعذر تحرير قفل الطلب؛ راجع حالته قبل المحاولة مجددًا",
    };
  }
}

interface WhatsAppMessage {
  requestId: string;
  fullName: string;
  email: string;
  phone: string | null;
}

export async function sendAccountSetupMessage(
  admin: SupabaseClient,
  request: WhatsAppMessage,
): Promise<string> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME;
  const appBaseUrl = process.env.APP_BASE_URL;
  const version = process.env.WHATSAPP_GRAPH_API_VERSION;
  const retryableStatuses = ["not_sent", "failed", "not_configured"];

  if (!token || !phoneNumberId || !templateName || !appBaseUrl ||
    !version || !/^v\d+\.\d+$/.test(version) || !request.phone) {
    const { data, error } = await admin.from("teacher_requests")
      .update({ whatsapp_status: "not_configured" })
      .eq("id", request.requestId)
      .in("whatsapp_status", retryableStatuses)
      .select("id")
      .maybeSingle();
    if (error) return "status_unavailable";
    if (data) return "not_configured";

    const { data: current, error: readError } = await admin.from("teacher_requests")
      .select("whatsapp_status")
      .eq("id", request.requestId)
      .maybeSingle();
    return readError ? "status_unavailable" : current?.whatsapp_status || "unknown";
  }

  const { data: sendingClaim, error: sendingStateError } = await admin.from("teacher_requests")
    .update({ whatsapp_status: "sending" })
    .eq("id", request.requestId)
    .in("whatsapp_status", retryableStatuses)
    .select("id")
    .maybeSingle();
  if (sendingStateError) return "status_unavailable";
  if (!sendingClaim) {
    const { data: current, error } = await admin.from("teacher_requests")
      .select("whatsapp_status")
      .eq("id", request.requestId)
      .maybeSingle();
    return error ? "status_unavailable" : current?.whatsapp_status || "unknown";
  }

  let recoveryLink: string;
  try {
    const base = new URL(appBaseUrl);
    if (base.protocol !== "https:" && base.hostname !== "localhost") {
      throw new Error("APP_BASE_URL must use HTTPS");
    }
    if (base.username || base.password) throw new Error("APP_BASE_URL must not include credentials");
    const { data, error } = await admin.auth.admin.generateLink({
      type: "recovery",
      email: request.email,
    });
    if (error) throw error;
    const setupUrl = new URL("/auth/confirm", base);
    setupUrl.searchParams.set("token_hash", data.properties.hashed_token);
    setupUrl.searchParams.set("type", "recovery");
    setupUrl.searchParams.set("next", "/reset-password");
    recoveryLink = setupUrl.toString();
  } catch {
    const { error } = await admin.from("teacher_requests")
      .update({ whatsapp_status: "failed" })
      .eq("id", request.requestId);
    return error ? "status_unavailable" : "failed";
  }

  const apiUrl = `https://graph.facebook.com/${version}/${encodeURIComponent(phoneNumberId)}/messages`;
  const phone = request.phone.replace(/^\+/, "");
  const templateLanguage = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "ar";

  let response: Response;
  try {
    response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phone,
        type: "template",
        template: {
          name: templateName,
          language: { code: templateLanguage },
          components: [{
            type: "body",
            parameters: [
              { type: "text", text: request.fullName },
              { type: "text", text: request.email },
              { type: "text", text: recoveryLink },
            ],
          }],
        },
      }),
      cache: "no-store",
    });
  } catch {
    await admin.from("teacher_requests")
      .update({ whatsapp_status: "unknown" })
      .eq("id", request.requestId);
    return "unknown";
  }

  if (!response.ok) {
    const { error } = await admin.from("teacher_requests")
      .update({ whatsapp_status: "failed" })
      .eq("id", request.requestId);
    return error ? "status_unavailable" : "failed";
  }

  let messageId: string | undefined;
  try {
    const result = await response.json() as { messages?: Array<{ id?: string }> };
    messageId = result.messages?.[0]?.id;
  } catch {
    await admin.from("teacher_requests")
      .update({ whatsapp_status: "unknown" })
      .eq("id", request.requestId);
    return "unknown";
  }

  if (!messageId) {
    await admin.from("teacher_requests")
      .update({ whatsapp_status: "unknown" })
      .eq("id", request.requestId);
    return "unknown";
  }

  const { error } = await admin.from("teacher_requests").update({
    whatsapp_status: "sent",
    whatsapp_message_id: messageId,
  }).eq("id", request.requestId);

  return error ? "sent_status_unavailable" : "sent";
}
