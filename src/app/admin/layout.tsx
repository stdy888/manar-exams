import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/DashboardShell";
import {
  LayoutDashboard, GraduationCap, UserCheck, Users, Shield,
  FileText, UserSquare, BarChart3, ScrollText, Activity, Bell,
  HelpCircle, CreditCard, MessageSquare, Plug, Settings, Loader2
} from "lucide-react";

const items = [
  { label: "لوحة التحكم", href: "/admin/dashboard", icon: <LayoutDashboard /> },
  { label: "إدارة المدرسين", href: "/admin/teachers", icon: <GraduationCap /> },
  { label: "طلبات إنشاء الحسابات", href: "/admin/requests", icon: <UserCheck /> },
  { label: "إدارة المستخدمين", href: "/admin/users", icon: <Users /> },
  { label: "الأدوار والصلاحيات", href: "/admin/roles", icon: <Shield /> },
  { label: "إدارة الاختبارات", href: "/admin/exams", icon: <FileText /> },
  { label: "إدارة الطلاب", href: "/admin/students", icon: <UserSquare /> },
  { label: "الإحصائيات", href: "/admin/analytics", icon: <BarChart3 /> },
  { label: "سجل التدقيق", href: "/admin/logs", icon: <ScrollText /> },
  { label: "مركز الأمان", href: "/admin/security", icon: <Shield /> },
  { label: "مراقبة النظام", href: "/admin/system", icon: <Activity /> },
  { label: "الجلسات", href: "/admin/sessions", icon: <Activity /> },
  { label: "الإشعارات", href: "/admin/notifications", icon: <Bell /> },
  { label: "الدعم الفني", href: "/admin/support", icon: <HelpCircle /> },
  { label: "ملاحظات المستخدمين", href: "/admin/feedback", icon: <MessageSquare /> },
  { label: "الاشتراكات", href: "/admin/subscriptions", icon: <CreditCard /> },
  { label: "الرسائل والبث", href: "/admin/messages", icon: <MessageSquare /> },
  { label: "التكاملات", href: "/admin/integrations", icon: <Plug /> },
  { label: "الإعدادات", href: "/admin/settings", icon: <Settings /> },
];

async function AuthCheck({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles").select("full_name, role").eq("id", user.id).single();

  if (!profile || profile.role !== "platform_admin") redirect("/teacher/dashboard");

  return (
    <DashboardShell
      items={items}
      sidebarTitle="لوحة المالك"
      title="لوحة التحكم"
      user={{ name: profile.full_name || "مالك المنصة", role: "مالك المنصة" }}
    >
      {children}
    </DashboardShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-brand-purple" />
      </div>
    }>
      <AuthCheck>{children}</AuthCheck>
    </Suspense>
  );
}
