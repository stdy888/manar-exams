import { createClient } from "@/lib/supabase/client";
import type { ProfileRow, ServiceResult } from "@/types/db";

export async function signInWithPassword(
  email: string, password: string
): Promise<ServiceResult<{ userId: string; role: string }>> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { data: null, error: error.message.includes("Invalid login") ? "البريد أو كلمة المرور غير صحيحة" : error.message };
  if (!data.user) return { data: null, error: "تعذر تسجيل الدخول" };
  const { data: profile, error: pErr } = await supabase
    .from("profiles").select("id, full_name, role").eq("id", data.user.id)
    .single<Pick<ProfileRow, "id" | "full_name" | "role">>();
  if (pErr) return { data: null, error: "لم يتم العثور على ملف تعريف" };
  if (profile.role !== "teacher" && profile.role !== "platform_admin") {
    await supabase.auth.signOut();
    return { data: null, error: "الحساب غير مفعّل؛ انتظر موافقة المالك" };
  }
  return { data: { userId: data.user.id, role: profile.role }, error: null };
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
}

export async function getCurrentProfile(): Promise<ServiceResult<ProfileRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single<ProfileRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}
