import type { ServiceResult } from "@/types/db";

export interface NotificationRow {
  id: string; user_id: string; title: string; message: string | null;
  kind: string; read: boolean; link: string | null; created_at: string;
}

export async function getMyNotifications(): Promise<ServiceResult<NotificationRow[]>> {
  try {
    const response = await fetch("/api/notifications", { cache: "no-store" });
    const result = await response.json() as { notifications?: NotificationRow[]; error?: string };
    if (!response.ok) return { data: null, error: result.error || "تعذر تحميل الإشعارات" };
    return { data: result.notifications ?? [], error: null };
  } catch {
    return { data: null, error: "تعذر الاتصال بالخادم" };
  }
}

export async function getUnreadCount(): Promise<number> {
  try {
    const response = await fetch("/api/notifications?countOnly=1", { cache: "no-store" });
    if (!response.ok) return 0;
    const result = await response.json() as { unreadCount?: number };
    return result.unreadCount ?? 0;
  } catch {
    return 0;
  }
}

export async function markAsRead(id: string): Promise<ServiceResult<true>> {
  try {
    const response = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const result = await response.json() as { error?: string };
    if (!response.ok) return { data: null, error: result.error || "تعذر تحديث الإشعار" };
    return { data: true, error: null };
  } catch {
    return { data: null, error: "تعذر الاتصال بالخادم" };
  }
}

export async function markAllAsRead(): Promise<ServiceResult<true>> {
  try {
    const response = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    const result = await response.json() as { error?: string };
    if (!response.ok) return { data: null, error: result.error || "تعذر تحديث الإشعارات" };
    return { data: true, error: null };
  } catch {
    return { data: null, error: "تعذر الاتصال بالخادم" };
  }
}
