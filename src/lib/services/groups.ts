import { createClient } from "@/lib/supabase/client";
import type { ServiceResult } from "@/types/db";

export interface GroupRow {
  id: string; teacher_id: string; name: string;
  description: string | null; created_at: string; updated_at: string;
  students_count?: number;
}

export async function getMyGroups(): Promise<ServiceResult<GroupRow[]>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };

  const { data, error } = await supabase
    .from("groups").select("*").eq("teacher_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: error.message };

  const groups = (data ?? []) as GroupRow[];
  if (groups.length === 0) return { data: [], error: null };

  const ids = groups.map(g => g.id);
  const { data: links } = await supabase
    .from("student_groups").select("group_id").in("group_id", ids);

  const counts: Record<string, number> = {};
  for (const l of (links ?? []) as { group_id: string }[])
    counts[l.group_id] = (counts[l.group_id] || 0) + 1;

  return {
    data: groups.map(g => ({ ...g, students_count: counts[g.id] || 0 })),
    error: null,
  };
}

export async function createGroup(name: string, description?: string): Promise<ServiceResult<GroupRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { data, error } = await supabase
    .from("groups")
    .insert({ teacher_id: user.id, name: name.trim(), description: description?.trim() || null })
    .select("*").single<GroupRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function updateGroup(id: string, name: string, description?: string): Promise<ServiceResult<GroupRow>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("groups")
    .update({ name: name.trim(), description: description?.trim() || null, updated_at: new Date().toISOString() })
    .eq("id", id).select("*").single<GroupRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function deleteGroup(id: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { error } = await supabase.from("groups").delete().eq("id", id);
  if (error) return { data: null, error: error.message };
  return { data: true, error: null };
}

export async function getGroupStudentIds(groupId: string): Promise<ServiceResult<string[]>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("student_groups").select("student_id").eq("group_id", groupId);
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map((r: any) => r.student_id), error: null };
}

export async function addStudentToGroup(groupId: string, studentId: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { error } = await supabase.from("student_groups")
    .insert({ group_id: groupId, student_id: studentId });
  if (error && !error.message.includes("duplicate")) return { data: null, error: error.message };
  return { data: true, error: null };
}

export async function removeStudentFromGroup(groupId: string, studentId: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { error } = await supabase.from("student_groups")
    .delete().eq("group_id", groupId).eq("student_id", studentId);
  if (error) return { data: null, error: error.message };
  return { data: true, error: null };
}
