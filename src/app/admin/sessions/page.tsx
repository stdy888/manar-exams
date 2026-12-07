"use client";
import { useEffect, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { getActiveSessions, type SessionRow } from "@/lib/services/admin-services";
import { IconActivity, IconRefresh } from "@/components/ui/Icons";

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setSessions(await getActiveSessions());
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const adminSessions = sessions.filter(s => s.user_role === "platform_admin");

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">الجلسات</h1>
          <p className="text-sm text-brand-silver">آخر عمليات الدخول المسجلة</p>
        </div>
        <Button size="sm" variant="secondary" onClick={load} className="gap-1"><IconRefresh className="h-4 w-4" /> تحديث</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="إجمالي الدخولات" value={sessions.length} icon={<IconActivity />} />
        <StatCard label="دخولات المدراء" value={adminSessions.length} icon={<IconActivity />} tone="brand" />
        <StatCard label="دخولات المدرسين" value={sessions.length - adminSessions.length} icon={<IconActivity />} tone="success" />
      </div>

      <Card>
        <h2 className="font-semibold mb-3">آخر عمليات الدخول</h2>
        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : sessions.length === 0 ? <p className="text-sm text-brand-silver text-center py-8">لا توجد جلسات مسجلة</p>
        : (
          <div className="space-y-2">
            {sessions.map(s => (
              <div key={s.id} className="flex items-center justify-between gap-2 p-3 rounded-lg border border-border">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{s.user_name}</p>
                  <p className="text-xs text-brand-silver truncate">{s.user_agent || "—"}</p>
                </div>
                <Badge tone={s.user_role === "platform_admin" ? "brand" : "success"}>
                  {s.user_role === "platform_admin" ? "مالك" : "مدرس"}
                </Badge>
                <span className="text-xs text-brand-silver whitespace-nowrap">{new Date(s.created_at).toLocaleString("ar")}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="border-info/30 bg-info/5">
        <p className="text-xs text-brand-silver">
          ℹ️ لإدارة الجلسات بشكل أعمق (إبطال جلسة محددة، مراجعة refresh tokens) — استخدم Supabase Dashboard → Authentication → Sessions.
        </p>
      </Card>
    </div>
  );
}
