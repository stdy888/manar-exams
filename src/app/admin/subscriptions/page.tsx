"use client";
import { useEffect, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { createClient } from "@/lib/supabase/client";
import { CheckCircle2, Users } from "lucide-react";

const PLANS = [
  { key: "basic", name: "الأساسية", exams: 3, students: 20, desc: "اختبار واحد شهرياً" },
  { key: "pro", name: "الاحترافية", exams: 30, students: 500, desc: "اختبارات متعددة", highlight: true },
  { key: "school", name: "المدارس", exams: 999, students: 5000, desc: "غير محدود" },
];

export default function SubscriptionsPage() {
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase.from("profiles").select("*").eq("role", "teacher").order("created_at", { ascending: false });
    setTeachers(data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">الاشتراكات والباقات</h1>
        <p className="text-sm text-brand-silver">إدارة اشتراكات المدرسين</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map(plan => (
          <Card key={plan.key} className={plan.highlight ? "border-brand-purple/50 ring-2 ring-brand-purple/20" : ""}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold">{plan.name}</h3>
              {plan.highlight && <Badge tone="brand">الأكثر شيوعاً</Badge>}
            </div>
            <p className="text-sm text-brand-silver mb-4">{plan.desc}</p>
            <ul className="space-y-2 text-sm mb-4">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> {plan.exams === 999 ? "اختبارات غير محدودة" : `${plan.exams} اختبار`}</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> {plan.students} طالب</li>
            </ul>
          </Card>
        ))}
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2"><Users className="h-4 w-4" /> اشتراكات المدرسين ({teachers.length})</h2>
        </div>
        {loading ? <div className="flex justify-center p-8"><div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : teachers.length === 0 ? <p className="text-sm text-brand-silver text-center py-6">لا يوجد مدرسون بعد</p>
        : (
          <div className="space-y-2">
            {teachers.map(t => (
              <div key={t.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                <div>
                  <p className="font-medium text-sm">{t.full_name || "بدون اسم"}</p>
                  <p className="text-xs text-brand-silver">{t.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="success">أساسية</Badge>
                  <Button size="sm" variant="secondary">تعديل</Button>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-brand-silver mt-4 p-3 rounded-lg bg-surface-raised">
          ℹ️ لتفعيل الباقات المدفوعة، يتطلب ربط بوابة دفع (Stripe/Tap). يمكن إدارة الباقة يدوياً من هنا.
        </p>
      </Card>
    </div>
  );
}
