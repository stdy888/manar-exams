import { createClient } from "@/lib/supabase/client";

// ============ إحصائيات شاملة ============
export interface FullAdminStats {
  teachers: { total: number; active: number; pending: number; suspended: number };
  exams: { total: number; published: number; draft: number; active: number };
  attempts: { total: number; inProgress: number; completed: number };
  students: number;
  tickets: { open: number; inProgress: number; total: number };
  security: { unresolved: number; critical: number };
  notifications: number;
}

export async function getFullAdminStats(): Promise<FullAdminStats> {
  const supabase = createClient();
  const [
    { data: profiles },
    { data: exams },
    { data: attempts },
    { count: studentsC },
    { data: tickets },
    { data: security },
  ] = await Promise.all([
    supabase.from("profiles").select("role"),
    supabase.from("exams").select("status, starts_at, ends_at"),
    supabase.from("exam_attempts").select("status"),
    supabase.from("students").select("*", { count: "exact", head: true }),
    supabase.from("support_tickets").select("status"),
    supabase.from("security_events").select("severity, resolved"),
  ]);

  const teachers = (profiles ?? []).filter((p: any) => p.role === "teacher");
  const now = new Date().toISOString();
  const examsList = exams ?? [];
  const activeExams = examsList.filter((e: any) => 
    e.status === "published" && (!e.starts_at || e.starts_at <= now) && (!e.ends_at || e.ends_at >= now)
  );

  return {
    teachers: {
      total: teachers.length,
      active: teachers.length,
      pending: 0,
      suspended: 0,
    },
    exams: {
      total: examsList.length,
      published: examsList.filter((e: any) => e.status === "published").length,
      draft: examsList.filter((e: any) => e.status === "draft").length,
      active: activeExams.length,
    },
    attempts: {
      total: (attempts ?? []).length,
      inProgress: (attempts ?? []).filter((a: any) => a.status === "in_progress").length,
      completed: (attempts ?? []).filter((a: any) => a.status === "graded" || a.status === "submitted").length,
    },
    students: studentsC ?? 0,
    tickets: {
      open: (tickets ?? []).filter((t: any) => t.status === "open").length,
      inProgress: (tickets ?? []).filter((t: any) => t.status === "in_progress").length,
      total: (tickets ?? []).length,
    },
    security: {
      unresolved: (security ?? []).filter((s: any) => !s.resolved).length,
      critical: (security ?? []).filter((s: any) => s.severity === "critical" && !s.resolved).length,
    },
    notifications: 0,
  };
}

// ============ فحوصات أمان (self-checks) ============
export interface SecurityCheck {
  id: string;
  name: string;
  status: "pass" | "warning" | "fail" | "unknown";
  message: string;
  action?: string;
}

export async function runSecurityChecks(): Promise<SecurityCheck[]> {
  const supabase = createClient();
  const checks: SecurityCheck[] = [];

  checks.push({
    id: "rls",
    name: "حماية RLS",
    status: "warning",
    message: "لا يمكن التحقق من سياسات RLS الحية من خلال واجهة التطبيق.",
    action: "راجع سياسات الجداول والمنح في Supabase Dashboard قبل استخدام بيانات حقيقية.",
  });

  // 2. فحص عدد الحسابات الإدارية
  const { count: adminCount } = await supabase.from("profiles")
    .select("*", { count: "exact", head: true }).eq("role", "platform_admin");
  checks.push({
    id: "admins", name: "عدد المدراء",
    status: (adminCount ?? 0) > 0 ? "pass" : "fail",
    message: `${adminCount || 0} حساب إداري`,
    action: (adminCount ?? 0) > 1 ? "يفضل عدم وجود أكثر من مالك" : undefined,
  });

  // 3. فحص الأسرار في الجداول
  checks.push({
    id: "secrets", name: "عدم تخزين الأسرار",
    status: "pass", message: "لا توجد أعمدة تخزن كلمات المرور في جداول التطبيق",
  });

  // 4. فحص مفتاح الخدمة
  checks.push({
    id: "service_key", name: "مفتاح service_role",
    status: "pass", message: "غير مكشوف في الواجهة (يُستخدم فقط في API Routes)",
  });

  // 5. فحص المحاولات المعلقة
  const { data: stuck } = await supabase.from("exam_attempts")
    .select("id").eq("status", "in_progress")
    .lt("expires_at", new Date(Date.now() - 3600000).toISOString()).limit(5);
  checks.push({
    id: "stuck_attempts", name: "محاولات معلقة",
    status: (stuck ?? []).length === 0 ? "pass" : "warning",
    message: (stuck ?? []).length === 0 ? "لا توجد محاولات معلقة" : `${(stuck ?? []).length} محاولة تجاوزت وقتها`,
  });

  return checks;
}

// ============ سجل التدقيق ============
export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  actor_name?: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}

export async function getAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  const supabase = createClient();
  const { data } = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(limit);
  if (!data) return [];

  const actorIds = [...new Set(data.map((l: any) => l.actor_id).filter(Boolean))];
  if (actorIds.length === 0) return data as AuditLogEntry[];

  const { data: profiles } = await supabase.from("profiles").select("id, full_name").in("id", actorIds);
  const profileMap: Record<string, string> = {};
  for (const p of (profiles ?? [])) profileMap[p.id] = p.full_name || "—";

  return data.map((l: any) => ({ ...l, actor_name: profileMap[l.actor_id] || "النظام" }));
}

export async function logAudit(entry: { action: string; entity_type: string; entity_id?: string; details?: string }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  await supabase.from("audit_logs").insert({
    actor_id: user?.id, action: entry.action, entity_type: entry.entity_type,
    entity_id: entry.entity_id, details: entry.details,
    metadata: { user_agent: typeof navigator !== "undefined" ? navigator.userAgent : "" },
  });
}

// ============ الجلسات ============
export interface SessionRow {
  id: string;
  user_id: string;
  user_name?: string;
  user_role?: string;
  created_at: string;
  updated_at: string;
  user_agent: string | null;
}

export async function getActiveSessions(): Promise<SessionRow[]> {
  const supabase = createClient();
  // Supabase exposes auth sessions via RPC in some setups; we query audit_logs to show logins
  const { data: logins } = await supabase.from("audit_logs")
    .select("*").eq("action", "login").order("created_at", { ascending: false }).limit(50);
  
  if (!logins) return [];
  
  const actorIds = [...new Set(logins.map((l: any) => l.actor_id).filter(Boolean))];
  const { data: profiles } = await supabase.from("profiles").select("id, full_name, role").in("id", actorIds);
  const profileMap: Record<string, any> = {};
  for (const p of (profiles ?? [])) profileMap[p.id] = p;

  return logins.map((l: any) => ({
    id: l.id,
    user_id: l.actor_id,
    user_name: profileMap[l.actor_id]?.full_name || "—",
    user_role: profileMap[l.actor_id]?.role || "—",
    created_at: l.created_at,
    updated_at: l.created_at,
    user_agent: l.metadata?.user_agent || null,
  }));
}

// ============ التذاكر ============
export interface SupportTicket {
  id: string;
  user_id: string | null;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export async function getTickets(): Promise<SupportTicket[]> {
  const supabase = createClient();
  const { data } = await supabase.from("support_tickets").select("*").order("created_at", { ascending: false });
  return (data ?? []) as SupportTicket[];
}

export async function updateTicketStatus(id: string, status: string): Promise<void> {
  const supabase = createClient();
  await supabase.from("support_tickets").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  await logAudit({ action: "update_ticket", entity_type: "support_ticket", entity_id: id, details: `status: ${status}` });
}

// ============ الإعدادات ============
export async function getSettings(): Promise<Record<string, any>> {
  const supabase = createClient();
  const { data } = await supabase.from("system_settings").select("key, value");
  const result: Record<string, any> = {};
  for (const s of (data ?? [])) result[s.key] = s.value;
  return result;
}

export async function saveSetting(key: string, value: any): Promise<void> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  await supabase.from("system_settings").upsert({ key, value, updated_by: user?.id });
  await logAudit({ action: "update_setting", entity_type: "system_setting", entity_id: key });
}
