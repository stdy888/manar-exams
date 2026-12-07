import type { ServiceResult } from "@/types/db";

export interface TeacherRequestRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  review_status: "pending" | "reviewing" | "processing" | "approved" | "rejected" | string;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  processed_user_id: string | null;
  processing_started_at: string | null;
  whatsapp_status: string;
  whatsapp_message_id: string | null;
}

export type AccountRequestAction = "review" | "approve" | "reject" | "note" | "retry_whatsapp";

export interface AccountRequestUpdateResponse {
  whatsappStatus?: string;
  alreadyApproved?: boolean;
  request_id?: string;
  approved_now?: boolean;
  user?: { id: string; email: string };
  whatsapp?: { status: string; message: string };
  next_steps?: string[];
  status?: string;
  review_status?: string;
}

export async function getTeacherRequests(): Promise<ServiceResult<TeacherRequestRow[]>> {
  try {
    const response = await fetch("/api/admin/account-requests", { cache: "no-store" });
    const result = await response.json() as { requests?: TeacherRequestRow[]; error?: string };
    if (!response.ok) return { data: null, error: result.error || "تعذر تحميل الطلبات" };
    return { data: result.requests ?? [], error: null };
  } catch {
    return { data: null, error: "تعذر الاتصال بالخادم" };
  }
}

export async function updateAccountRequest(
  id: string,
  action: AccountRequestAction,
  note?: string,
): Promise<ServiceResult<AccountRequestUpdateResponse>> {
  try {
    const response = await fetch("/api/admin/account-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, note }),
    });
    const result = await response.json() as AccountRequestUpdateResponse & { error?: string };
    if (!response.ok || result.error) {
      return { data: null, error: result.error || "تعذر تحديث الطلب" };
    }
    return {
      data: result,
      error: null,
    };
  } catch {
    return { data: null, error: "تعذر الاتصال بالخادم" };
  }
}
