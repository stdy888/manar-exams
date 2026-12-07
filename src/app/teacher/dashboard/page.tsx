"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getFullTeacherStats, type FullTeacherStats } from "@/lib/services/teacher-stats";
import { getCurrentProfile } from "@/lib/services/auth";
import {
  IconExam, IconCheckCircle, IconClock, IconLayers, IconUsers, IconPlus,
  IconAlert, IconArrowRight, IconActivity, IconBarChart, IconCheckAll,
} from "@/components/ui/Icons";

export default function TeacherDashboard() {
  const [stats, setStats] = useState<FullTeacherStats | null>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true); setError(null);
    const [s, p] = await Promise.all([getFullTeacherStats(), getCurrentProfile()]);
    setLoading(false);
    if (s.error) setError(s.error); else setStats(s.data);
    if (p.data) setProfile(p.data);
  }
  useEffect(() => { load(); }, []);

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (error) return <Card><p className="text-danger">{error}</p><Button onClick={load} className="mt-3">إعادة</Button></Card>;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "صباح الخير" : hour < 18 ? "مساء الخير" : "مساء الخير";

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {profile?.expires_at && (
        <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-500">
          <div className="flex items-center gap-3">
            <IconAlert />
            <p className="text-sm font-medium">صلاحية حسابك تنتهي في {new Date(profile.expires_at).toLocaleDateString("ar")}</p>
          </div>
          <Link href="/teacher/settings"><Button size="sm" variant="ghost" className="text-amber-500">تجديد</Button></Link>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{greeting}، {profile?.full_name || "أستاذنا"}</h1>
          <p className="mt-1 text-sm text-brand-silver">
            لديك {stats?.activeExams ?? 0} اختبار نشط و{stats?.inProgressAttempts ?? 0} طالب يجرون اختباراتهم الآن.
          </p>
        </div>
        <Link href="/teacher/exams/new"><Button className="gap-2"><IconPlus className="h-4 w-4" /> اختبار جديد</Button></Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="إجمالي الاختبارات" value={stats?.totalExams ?? 0} icon={<IconExam />} />
        <StatCard label="اختبارات نشطة" value={stats?.activeExams ?? 0} icon={<IconActivity />} tone="success" />
        <StatCard label="الطلاب" value={stats?.totalStudents ?? 0} icon={<IconUsers />} />
        <StatCard label="بنك الأسئلة" value={0} icon={<IconLayers />} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="مسودات" value={stats?.draftExams ?? 0} icon={<IconExam />} tone="warning" />
        <StatCard label="مجدولة" value={stats?.scheduledExams ?? 0} icon={<IconClock />} tone="warning" />
        <StatCard label="تحتاج تصحيح" value={stats?.needsGrading ?? 0} icon={<IconCheckAll />} tone="danger" />
        <StatCard label="نتائج غير معتمدة" value={stats?.unapprovedResults ?? 0} icon={<IconBarChart />} tone="danger" />
      </div>

      <Card>
        <h2 className="mb-4 font-semibold">اختصارات سريعة</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/teacher/exams" className="group">
            <div className="rounded-xl border border-border p-4 hover:border-brand-purple/50 transition">
              <IconExam className="h-6 w-6 text-brand-purple mb-2" />
              <p className="font-semibold">اختباراتي</p>
              <p className="text-xs text-brand-silver mt-1">{stats?.totalExams ?? 0} اختبار</p>
            </div>
          </Link>
          <Link href="/teacher/students" className="group">
            <div className="rounded-xl border border-border p-4 hover:border-brand-purple/50 transition">
              <IconUsers className="h-6 w-6 text-brand-purple mb-2" />
              <p className="font-semibold">الطلاب</p>
              <p className="text-xs text-brand-silver mt-1">{stats?.totalStudents ?? 0} طالب</p>
            </div>
          </Link>
          <Link href="/teacher/monitoring" className="group">
            <div className="rounded-xl border border-border p-4 hover:border-brand-purple/50 transition">
              <IconActivity className="h-6 w-6 text-brand-purple mb-2" />
              <p className="font-semibold">المراقبة</p>
              <p className="text-xs text-brand-silver mt-1">{stats?.inProgressAttempts ?? 0} جارٍ</p>
            </div>
          </Link>
          <Link href="/teacher/results" className="group">
            <div className="rounded-xl border border-border p-4 hover:border-brand-purple/50 transition">
              <IconBarChart className="h-6 w-6 text-brand-purple mb-2" />
              <p className="font-semibold">النتائج</p>
              <p className="text-xs text-brand-silver mt-1">{stats?.completedAttempts ?? 0} مكتملة</p>
            </div>
          </Link>
        </div>
      </Card>

      {(stats?.needsGrading ?? 0) > 0 || (stats?.unapprovedResults ?? 0) > 0 ? (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <h3 className="font-semibold text-amber-500 mb-3">مهام تحتاج إجراء</h3>
          <div className="space-y-2">
            {(stats?.needsGrading ?? 0) > 0 && (
              <Link href="/teacher/grading" className="flex items-center justify-between rounded-lg bg-background/50 p-3 hover:bg-background transition">
                <span className="text-sm">{stats?.needsGrading} إجابة تحتاج تصحيح يدوي</span>
                <IconArrowRight className="text-amber-500" />
              </Link>
            )}
            {(stats?.unapprovedResults ?? 0) > 0 && (
              <Link href="/teacher/results" className="flex items-center justify-between rounded-lg bg-background/50 p-3 hover:bg-background transition">
                <span className="text-sm">{stats?.unapprovedResults} نتيجة تحتاج اعتماد</span>
                <IconArrowRight className="text-amber-500" />
              </Link>
            )}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
