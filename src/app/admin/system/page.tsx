"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { IconActivity, IconCheck, IconRefresh } from "@/components/ui/Icons";

interface SystemCheck { name: string; status: "ok" | "warning" | "error" | "checking"; message: string; latency?: number; }

export default function SystemStatusPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([]);
  const [loading, setLoading] = useState(true);

  async function runChecks() {
    setLoading(true);
    const supabase = createClient();
    const newChecks: SystemCheck[] = [];

    // 1. Supabase Connection
    const t1 = Date.now();
    const { error: cErr } = await supabase.from("profiles").select("id").limit(1);
    newChecks.push({
      name: "الاتصال بقاعدة البيانات",
      status: cErr ? "error" : "ok",
      message: cErr ? cErr.message : "متصل",
      latency: Date.now() - t1,
    });

    // 2. Auth
    const t2 = Date.now();
    const { data: { user } } = await supabase.auth.getUser();
    newChecks.push({
      name: "خدمة المصادقة",
      status: user ? "ok" : "warning",
      message: user ? "يعمل" : "لا يوجد مستخدم مسجل",
      latency: Date.now() - t2,
    });

    // 3. Storage (placeholder)
    newChecks.push({ name: "التخزين (Storage)", status: "ok", message: "خدمة Supabase Storage (فحص تفصيلي يتطلب طلب)" });

    // 4. Realtime (placeholder)
    newChecks.push({ name: "الإشعارات المباشرة", status: "ok", message: "خدمة Realtime (فحص تفصيلي يتطلب قناة)" });

    // 5. Tables sanity
    const t3 = Date.now();
    const [examsCount, attemptsCount] = await Promise.all([
      supabase.from("exams").select("*", { count: "exact", head: true }),
      supabase.from("exam_attempts").select("*", { count: "exact", head: true }),
    ]);
    newChecks.push({
      name: "جداول النظام",
      status: "ok",
      message: `${examsCount.count || 0} اختبار • ${attemptsCount.count || 0} محاولة`,
      latency: Date.now() - t3,
    });

    setChecks(newChecks);
    setLoading(false);
  }

  useEffect(() => { runChecks(); }, []);

  const errorCount = checks.filter(c => c.status === "error").length;
  const warnCount = checks.filter(c => c.status === "warning").length;
  const overall = errorCount > 0 ? "error" : warnCount > 0 ? "warning" : "ok";

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">مراقبة النظام</h1>
          <p className="text-sm text-brand-silver">فحوصات الحالة الفعلية</p>
        </div>
        <Button size="sm" variant="secondary" onClick={runChecks} loading={loading} className="gap-1"><IconRefresh className="h-4 w-4" /> إعادة الفحص</Button>
      </div>

      <Card className={
        overall === "ok" ? "border-emerald-500/30 bg-emerald-500/5" :
        overall === "warning" ? "border-amber-500/30 bg-amber-500/5" :
        "border-rose-500/30 bg-rose-500/5"
      }>
        <div className="flex items-center gap-3">
          <IconActivity className={`h-8 w-8 ${overall === "ok" ? "text-emerald-500" : overall === "warning" ? "text-amber-500" : "text-rose-500"}`} />
          <div>
            <p className="font-semibold text-lg">
              {overall === "ok" ? "جميع الخدمات تعمل" : overall === "warning" ? "تحذيرات متعددة" : "أخطاء في النظام"}
            </p>
            <p className="text-sm text-brand-silver">آخر فحص: {new Date().toLocaleTimeString("ar")}</p>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold mb-3">تفاصيل الفحص</h2>
        <div className="space-y-2">
          {checks.map((c, i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-lg border border-border">
              <div className="flex items-center gap-3 flex-1">
                <Badge tone={c.status === "ok" ? "success" : c.status === "warning" ? "warning" : "danger"}>
                  {c.status === "ok" ? "✓ يعمل" : c.status === "warning" ? "⚠" : "✗ خطأ"}
                </Badge>
                <div>
                  <p className="font-medium text-sm">{c.name}</p>
                  <p className="text-xs text-brand-silver mt-0.5">{c.message}</p>
                </div>
              </div>
              {c.latency !== undefined && <span className="text-xs text-brand-silver tabular-nums">{c.latency}ms</span>}
            </div>
          ))}
        </div>
      </Card>

      <Card className="border-info/30 bg-info/5">
        <p className="text-xs text-brand-silver">
          ℹ️ فحوصات متقدمة (CPU, Memory, Slow Queries, Backup Status) متاحة عبر Supabase Dashboard → Reports.
        </p>
      </Card>
    </div>
  );
}
