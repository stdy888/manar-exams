import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/layout/DashboardShell";
import {
  LayoutDashboard, FileText, Plus, Library, Users, Target,
  Activity, CheckCircle2, BarChart3, MessageSquare, Bell, Settings, HelpCircle, Loader2
} from "lucide-react";

const items = [
  { label: "لوحة التحكم", href: "/teacher/dashboard", icon: <LayoutDashboard /> },
  { label: "اختباراتي", href: "/teacher/exams", icon: <FileText /> },
  { label: "إنشاء اختبار", href: "/teacher/exams/new", icon: <Plus /> },
  { label: "بنك الأسئلة", href: "/teacher/question-bank", icon: <Library /> },
  { label: "الطلاب", href: "/teacher/students", icon: <Users /> },
  { label: "المجموعات", href: "/teacher/groups", icon: <Target /> },
  { label: "المراقبة", href: "/teacher/monitoring", icon: <Activity /> },
  { label: "التصحيح", href: "/teacher/grading", icon: <CheckCircle2 /> },
  { label: "النتائج", href: "/teacher/results", icon: <BarChart3 /> },
  { label: "الرسائل", href: "/teacher/messages", icon: <MessageSquare /> },
  { label: "الإشعارات", href: "/teacher/notifications", icon: <Bell /> },
  { label: "الإعدادات", href: "/teacher/settings", icon: <Settings /> },
  { label: "المساعدة", href: "/teacher/help", icon: <HelpCircle /> },
];

async function AuthCheck({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles").select("full_name, role").eq("id", user.id).single();

  if (!profile || profile.role !== "teacher")
    redirect(profile?.role === "platform_admin" ? "/admin/dashboard" : "/login");

  return (
    <DashboardShell
      items={items}
      sidebarTitle="لوحة المدرس"
      title="لوحة التحكم"
      user={{
        name: profile.full_name || "مستخدم",
        role: profile.role === "platform_admin" ? "مالك المنصة" : "مدرس",
      }}
    >
      {children}
    </DashboardShell>
  );
}

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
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
