import { createClient } from "@/lib/supabase/client";
import type { ProfileRow, ServiceResult } from "@/types/db";

export async function getAllProfiles(): Promise<ServiceResult<ProfileRow[]>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles").select("*").order("created_at", { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: data ?? [], error: null };
}

export async function getProfilesByRole(role: string): Promise<ServiceResult<ProfileRow[]>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles").select("*").eq("role", role).order("created_at", { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: data ?? [], error: null };
}

export async function updateOwnProfile(fullName: string): Promise<ServiceResult<ProfileRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, updated_at: new Date().toISOString() })
    .eq("id", user.id).select("*").single<ProfileRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

/** تسمية الدور العربي — مطابقة لقيم قاعدة البيانات الحقيقية */
export function roleLabel(role: string): string {
  return ({ platform_admin: "مالك المنصة", teacher: "مدرّس" } as Record<string, string>)[role] ?? role;
}

export function roleTone(role: string): "brand" | "success" | "info" | "gray" {
  return ({ platform_admin: "brand", teacher: "success" } as const)[role as "platform_admin"] ?? "gray";
}
