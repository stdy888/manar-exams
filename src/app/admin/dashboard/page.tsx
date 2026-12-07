"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getFullAdminStats, getAuditLogs, type FullAdminStats, type AuditLogEntry } from "@/lib/services/admin-services";
import {
  IconUsers, IconTeacher, IconExam, IconActivity, IconArrowRight, IconRefresh,
  IconBarChart, IconBell, IconShield, IconHelp, IconCheck, IconClock, IconAlert
} from "@/components/ui/Icons";

export default function AdminDashboard() {
  const [stats, setStats] = useState<FullAdminStats | null>(null);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const [s, l] = await Promise.all([getFullAdminStats(), getAuditLogs(8)]);
    setStats(s); setLogs(l);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  if (loading || !stats) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">لوحة المالك</h1>
          <p className="text-sm text-brand-silver">آخر تحديث: {new Date().toLocaleTimeString("ar")}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={load} className="gap-1"><IconRefresh className="h-4 w-4" /> تحديث</Button>
      </div>

      {stats.security.critical > 0 && (
        <Link href="/admin/security">
          <Card className="border-rose-500/30 bg-rose-500/5 hover:border-rose-500/50 transition cursor-pointer">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <IconAlert className="h-6 w-6 text-rose-500" />
                <div>
                  <p className="font-semibold text-rose-500">{stats.security.critical} تنبيه أمني حرج</p>
                  <p className="text-xs text-brand-silver mt-0.5">يحتاج مراجعة فورية</p>
                </div>
              </div>
              <IconArrowRight className="text-rose-500" />
            </div>
          </Card>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="المدرسون" value={stats.teachers.total} icon={<IconTeacher />} tone="success" hint={`${stats.teachers.active} نشط`} />
        <StatCard label="الطلاب" value={stats.students} icon={<IconUsers />} tone="brand" />
        <StatCard label="الاختبارات" value={stats.exams.total} icon={<IconExam />} tone="warning" hint={`${stats.exams.active} نشط الآن`} />
        <StatCard label="المحاولات" value={stats.attempts.total} icon={<IconActivity />} tone="danger" hint={`${stats.attempts.inProgress} جارية`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/admin/support">
          <Card className="hover:border-brand-purple/40 transition cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-brand-silver">تذاكر الدعم المفتوحة</p>
                <p className="text-2xl font-bold mt-1">{stats.tickets.open + stats.tickets.inProgress}</p>
                <p className="text-xs text-brand-silver mt-1">من {stats.tickets.total}</p>
              </div>
              <IconHelp className="h-8 w-8 text-brand-purple/50" />
            </div>
          </Card>
        </Link>
        <Link href="/admin/security">
          <Card className="hover:border-brand-purple/40 transition cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-brand-silver">تنبيهات أمنية</p>
                <p className="text-2xl font-bold mt-1">{stats.security.unresolved}</p>
                <p className="text-xs text-brand-silver mt-1">{stats.security.critical} حرج</p>
              </div>
              <IconShield className="h-8 w-8 text-rose-500/50" />
            </div>
          </Card>
        </Link>
        <Link href="/admin/system">
          <Card className="hover:border-brand-purple/40 transition cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-brand-silver">حالة النظام</p>
                <p className="text-lg font-bold mt-1 text-emerald-500 flex items-center gap-1"><IconCheck className="h-4 w-4" /> يعمل</p>
                <p className="text-xs text-brand-silver mt-1">آخر فحص: الآن</p>
              </div>
              <IconActivity className="h-8 w-8 text-emerald-500/50" />
            </div>
          </Card>
        </Link>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">آخر النشاطات الإدارية</h2>
          <Link href="/admin/logs"><Button size="sm" variant="ghost">عرض الكل</Button></Link>
        </div>
        {logs.length === 0 ? (
          <p className="text-sm text-brand-silver text-center py-6">لا توجد نشاطات مسجلة بعد</p>
        ) : (
          <div className="divide-y divide-border">
            {logs.map(l => (
              <div key={l.id} className="py-2 flex items-center justify-between gap-2 text-sm">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{l.action}</p>
                  <p className="text-xs text-brand-silver truncate">{l.actor_name} • {l.entity_type}</p>
                </div>
                <span className="text-xs text-brand-silver whitespace-nowrap">{new Date(l.created_at).toLocaleString("ar")}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h2 className="font-semibold mb-3">اختصارات سريعة</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/admin/teachers"><Button variant="secondary" className="w-full justify-between">المدرسون <IconArrowRight /></Button></Link>
          <Link href="/admin/users"><Button variant="secondary" className="w-full justify-between">المستخدمون <IconArrowRight /></Button></Link>
          <Link href="/admin/security"><Button variant="secondary" className="w-full justify-between">مركز الأمان <IconArrowRight /></Button></Link>
          <Link href="/admin/settings"><Button variant="secondary" className="w-full justify-between">الإعدادات <IconArrowRight /></Button></Link>
        </div>
      </Card>
    </div>
  );
}
