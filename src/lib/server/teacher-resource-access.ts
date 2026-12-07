import "server-only";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function getTeacherSession() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw new Error("تعذر التحقق من صلاحيات المدرس");
  if (!profile || profile.role !== "teacher") redirect(profile?.role === "platform_admin" ? "/admin/dashboard" : "/login");
  return { supabase, user };
}

export async function requireOwnedTeacherExam(examId: string) {
  const { supabase, user } = await getTeacherSession();
  const { data: exam, error } = await supabase
    .from("exams")
    .select("id")
    .eq("id", examId)
    .eq("teacher_id", user.id)
    .maybeSingle();
  if (error) throw new Error("تعذر التحقق من ملكية الاختبار");
  if (!exam) notFound();
}

export async function requireOwnedTeacherAttempt(examId: string, attemptId: string) {
  const { supabase, user } = await getTeacherSession();
  const { data: attempt, error } = await supabase
    .from("exam_attempts")
    .select("id")
    .eq("id", attemptId)
    .eq("exam_id", examId)
    .eq("teacher_id", user.id)
    .maybeSingle();
  if (error) throw new Error("تعذر التحقق من ملكية محاولة الاختبار");
  if (!attempt) notFound();
}

export async function requireOwnedTeacherStudent(studentId: string) {
  const { supabase, user } = await getTeacherSession();
  const { data: student, error } = await supabase
    .from("students")
    .select("id")
    .eq("id", studentId)
    .eq("teacher_id", user.id)
    .maybeSingle();
  if (error) throw new Error("تعذر التحقق من ملكية ملف الطالب");
  if (!student) notFound();
}

export async function requireOwnedTeacherGroup(groupId: string) {
  const { supabase, user } = await getTeacherSession();
  const { data: group, error } = await supabase
    .from("groups")
    .select("id")
    .eq("id", groupId)
    .eq("teacher_id", user.id)
    .maybeSingle();
  if (error) throw new Error("تعذر التحقق من ملكية المجموعة");
  if (!group) notFound();
}
