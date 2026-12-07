import { createClient } from "@/lib/supabase/client";
import type { ServiceResult } from "@/types/db";

export interface StudentRow {
  id: string;
  teacher_id: string;
  student_code: string;
  full_name: string;
  class_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface NewStudentInput {
  student_code: string;
  full_name: string;
  class_name?: string;
}

export async function getMyStudents(): Promise<ServiceResult<StudentRow[]>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { data, error } = await supabase
    .from("students")
    .select("*")
    .eq("teacher_id", user.id)
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: data ?? [], error: null };
}

export async function createStudent(input: NewStudentInput): Promise<ServiceResult<StudentRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { data, error } = await supabase
    .from("students")
    .insert({
      teacher_id: user.id,
      student_code: input.student_code.trim(),
      full_name: input.full_name.trim(),
      class_name: input.class_name?.trim() || null,
    })
    .select("*")
    .single<StudentRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function updateStudent(id: string, input: Partial<NewStudentInput>): Promise<ServiceResult<StudentRow>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { data, error } = await supabase
    .from("students")
    .update({
      ...(input.student_code !== undefined && { student_code: input.student_code.trim() }),
      ...(input.full_name !== undefined && { full_name: input.full_name.trim() }),
      ...(input.class_name !== undefined && { class_name: input.class_name?.trim() || null }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("teacher_id", user.id)
    .select("*")
    .single<StudentRow>();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function deleteStudent(id: string): Promise<ServiceResult<true>> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: "غير مسجل دخول" };
  const { error } = await supabase.from("students").delete().eq("id", id).eq("teacher_id", user.id);
  if (error) return { data: null, error: error.message };
  return { data: true, error: null };
}
