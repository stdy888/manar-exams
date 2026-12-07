"use client";
import { useEffect, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { createClient } from "@/lib/supabase/client";
import { IconBarChart, IconUsers, IconExam, IconActivity, IconTeacher } from "@/components/ui/Icons";

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState({ profiles: 0, teachers: 0, exams: 0, attempts: 0, students: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const [p, t, e, a, s] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "teacher"),
        supabase.from("exams").select("*", { count: "exact", head: true }),
        supabase.from("exam_attempts").select("*", { count: "exact", head: true }),
        supabase.from("students").select("*", { count: "exact", head: true }),
      ]);
      setStats({
        profiles: p.count ?? 0, teachers: t.count ?? 0, exams: e.count ?? 0,
        attempts: a.count ?? 0, students: s.count ?? 0,
      });
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">إحصائيات المنصة</h1>
        <p className="text-sm text-brand-silver">أرقام حقيقية من قاعدة البيانات</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="إجمالي الحسابات" value={stats.profiles} icon={<IconUsers />} />
        <StatCard label="المدرسون" value={stats.teachers} icon={<IconTeacher />} tone="success" />
        <StatCard label="الطلاب (جدول منفصل)" value={stats.students} icon={<IconUsers />} tone="brand" />
        <StatCard label="الاختبارات" value={stats.exams} icon={<IconExam />} tone="warning" />
        <StatCard label="المحاولات" value={stats.attempts} icon={<IconActivity />} tone="danger" />
        <StatCard label="متوسط المحاولات/اختبار" value={stats.exams > 0 ? (stats.attempts / stats.exams).toFixed(1) : "0"} icon={<IconBarChart />} />
      </div>
    </div>
  );
}
