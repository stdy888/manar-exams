import { createClient } from "@/lib/supabase/client";

export interface MessageTemplate {
  id: string;
  teacher_id: string | null;
  category: string;
  title: string;
  body: string;
  is_default: boolean;
  usage_count: number;
  created_at: string;
}

export async function getTemplates(): Promise<MessageTemplate[]> {
  const supabase = createClient();
  const { data } = await supabase.from("message_templates").select("*")
    .order("is_default", { ascending: false })
    .order("usage_count", { ascending: false });
  return (data ?? []) as MessageTemplate[];
}

export async function createTemplate(input: { category: string; title: string; body: string }): Promise<{ error?: string }> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "غير مسجل" };
  const { error } = await supabase.from("message_templates").insert({
    teacher_id: user.id, category: input.category,
    title: input.title.trim(), body: input.body.trim(), is_default: false,
  });
  return { error: error?.message };
}

export async function updateTemplate(id: string, input: { title: string; body: string }): Promise<{ error?: string }> {
  const supabase = createClient();
  const { error } = await supabase.from("message_templates").update({
    title: input.title.trim(), body: input.body.trim(),
  }).eq("id", id);
  return { error: error?.message };
}

export async function deleteTemplate(id: string): Promise<{ error?: string }> {
  const supabase = createClient();
  const { error } = await supabase.from("message_templates").delete().eq("id", id);
  return { error: error?.message };
}

export async function incrementUsage(id: string): Promise<void> {
  const supabase = createClient();
  const { data } = await supabase.from("message_templates").select("usage_count").eq("id", id).single();
  if (data) await supabase.from("message_templates").update({ usage_count: data.usage_count + 1 }).eq("id", id);
}

export function substituteVars(text: string, vars: Record<string, string>): string {
  let result = text;
  for (const [k, v] of Object.entries(vars)) {
    result = result.replace(new RegExp(`\\{${k}\\}`, "g"), v);
  }
  return result;
}

export const CATEGORIES = [
  { key: "welcome", label: "الترحيب" },
  { key: "instruction", label: "التعليمات" },
  { key: "integrity", label: "الأمانة العلمية" },
  { key: "warning", label: "التنبيهات" },
  { key: "time", label: "الوقت" },
  { key: "connection", label: "الاتصال" },
  { key: "submission", label: "التسليم" },
  { key: "general", label: "عام" },
];
