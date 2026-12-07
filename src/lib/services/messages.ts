export interface SendMessageInput {
  recipientIds: string[];
  title: string;
  message: string;
  link?: string;
  category: "admin_message" | "teacher_message";
}

export async function sendMessage(input: SendMessageInput): Promise<{ success: boolean; error?: string }> {
  if (!input.recipientIds.length) return { success: false, error: "لا يوجد مستلمون" };
  if (!input.title.trim()) return { success: false, error: "العنوان مطلوب" };

  try {
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipientIds: input.recipientIds,
        title: input.title,
        message: input.message,
        category: input.category,
      }),
    });
    const result = await response.json() as { error?: string };
    if (!response.ok) return { success: false, error: result.error || "فشل الإرسال" };
    return { success: true };
  } catch {
    return { success: false, error: "تعذر الاتصال بالخادم" };
  }
}

export async function getAllTeacherIds(): Promise<string[]> {
  const { data, error } = await getTeacherRecipients();
  return error ? [] : (data ?? []).map((row) => row.id);
}

export async function getAllUserIds(): Promise<string[]> {
  return [];
}

export async function getMyStudentIds(): Promise<string[]> {
  return [];
}

export async function getTeacherRecipients(): Promise<{
  data: { id: string; full_name: string | null }[] | null;
  error: string | null;
}> {
  try {
    const response = await fetch("/api/messages?recipients=teachers", { cache: "no-store" });
    const result = await response.json() as {
      recipients?: { id: string; full_name: string | null }[];
      error?: string;
    };
    if (!response.ok) return { data: null, error: result.error || "تعذر تحميل المدرسين" };
    return { data: result.recipients ?? [], error: null };
  } catch {
    return { data: null, error: "تعذر الاتصال بالخادم" };
  }
}

export async function getSentMessages(): Promise<{ id: string; title: string; message: string | null; created_at: string; recipient_count: number }[]> {
  try {
    const response = await fetch("/api/messages", { cache: "no-store" });
    if (!response.ok) return [];
    const result = await response.json() as { messages?: { id: string; title: string; message: string | null; created_at: string; recipient_count: number }[] };
    return result.messages ?? [];
  } catch {
    return [];
  }
}
