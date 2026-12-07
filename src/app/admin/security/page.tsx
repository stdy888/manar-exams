"use client";
import { useEffect, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { runSecurityChecks, type SecurityCheck } from "@/lib/services/admin-services";
import { createClient } from "@/lib/supabase/client";
import { IconShield, IconCheck, IconAlert, IconRefresh, IconActivity } from "@/components/ui/Icons";

export default function SecurityCenter() {
  const [checks, setChecks] = useState<SecurityCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [securityEvents, setSecurityEvents] = useState<any[]>([]);

  async function load() {
    setLoading(true);
    const [c, supabase] = await Promise.all([
      runSecurityChecks(),
      Promise.resolve(createClient()),
    ]);
    setChecks(c);
    const { data } = await supabase.from("security_events").select("*")
      .eq("resolved", false).order("created_at", { ascending: false }).limit(20);
    setSecurityEvents(data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function resolveEvent(id: string) {
    const supabase = createClient();
    await supabase.from("security_events").update({ resolved: true }).eq("id", id);
    load();
  }

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  const passCount = checks.filter(c => c.status === "pass").length;
  const warnCount = checks.filter(c => c.status === "warning").length;
  const failCount = checks.filter(c => c.status === "fail").length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">مركز الأمان</h1>
          <p className="text-sm text-brand-silver">فحوصات دورية لحالة النظام الأمني</p>
        </div>
        <Button size="sm" variant="secondary" onClick={load} className="gap-1"><IconRefresh className="h-4 w-4" /> إعادة الفحص</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="فحوصات ناجحة" value={passCount} icon={<IconCheck />} tone="success" />
        <StatCard label="تحذيرات" value={warnCount} icon={<IconAlert />} tone="warning" />
        <StatCard label="فشل" value={failCount} icon={<IconAlert />} tone="danger" />
      </div>

      <Card>
        <h2 className="font-semibold mb-4">نتائج الفحص</h2>
        <div className="space-y-2">
          {checks.map(c => (
            <div key={c.id} className={`flex items-start justify-between gap-3 rounded-lg p-3 border ${
              c.status === "pass" ? "border-emerald-500/30 bg-emerald-500/5" :
              c.status === "warning" ? "border-amber-500/30 bg-amber-500/5" :
              c.status === "fail" ? "border-rose-500/30 bg-rose-500/5" :
              "border-border"
            }`}>
              <div className="flex items-start gap-3 flex-1">
                <div className="mt-0.5">
                  {c.status === "pass" ? <IconCheck className="h-5 w-5 text-emerald-500" /> :
                   c.status === "fail" ? <IconAlert className="h-5 w-5 text-rose-500" /> :
                   <IconAlert className="h-5 w-5 text-amber-500" />}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">{c.name}</p>
                  <p className="text-xs text-brand-silver mt-1">{c.message}</p>
                  {c.action && <p className="text-xs text-amber-500 mt-1">💡 {c.action}</p>}
                </div>
              </div>
              <Badge tone={c.status === "pass" ? "success" : c.status === "fail" ? "danger" : "warning"}>
                {c.status === "pass" ? "ناجح" : c.status === "fail" ? "فشل" : "تحذير"}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold mb-4 flex items-center gap-2"><IconActivity className="h-4 w-4" /> التنبيهات الأمنية غير المعالجة ({securityEvents.length})</h2>
        {securityEvents.length === 0 ? (
          <p className="text-sm text-brand-silver text-center py-6">لا توجد تنبيهات أمنية</p>
        ) : (
          <div className="space-y-2">
            {securityEvents.map(e => (
              <div key={e.id} className={`flex items-start justify-between gap-2 rounded-lg p-3 border ${
                e.severity === "critical" ? "border-rose-500/30 bg-rose-500/5" :
                e.severity === "warning" ? "border-amber-500/30 bg-amber-500/5" : "border-border"
              }`}>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge tone={e.severity === "critical" ? "danger" : e.severity === "warning" ? "warning" : "info"}>
                      {e.severity}
                    </Badge>
                    <p className="font-medium text-sm">{e.event_type}</p>
                  </div>
                  <p className="text-xs text-brand-silver">{new Date(e.created_at).toLocaleString("ar")}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => resolveEvent(e.id)}>معالجة</Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="border-info/30 bg-info/5">
        <h3 className="font-semibold text-info mb-2">ملاحظات هامة</h3>
        <ul className="text-xs text-brand-silver space-y-1">
          <li>• الفحوصات الآلية ليست بديلاً عن مراجعة يدوية دورية</li>
          <li>• راجع Supabase Dashboard لفحص RLS الفعلي والأدوار</li>
          <li>• لا يمكن فحص مستوى الأداء والنسخ الاحتياطي من الواجهة</li>
          <li>• المفتاح service_role موجود فقط في متغيرات البيئة (Server-side)</li>
        </ul>
      </Card>
    </div>
  );
}
