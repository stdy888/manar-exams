"use client";
import { useEffect, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { createClient } from "@/lib/supabase/client";
import { IconExam, IconActivity } from "@/components/ui/Icons";

export default function AdminExamsPage() {
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("exams").select("id, title, status, created_at, teacher_id, total_points, duration_minutes").order("created_at", { ascending: false }).limit(100);
      setExams(data ?? []);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">إدارة الاختبارات</h1>
        <p className="text-sm text-brand-silver">عرض إداري (محتوى الاختبارات يبقى ملكاً للمدرس)</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="إجمالي" value={exams.length} icon={<IconExam />} />
        <StatCard label="منشورة" value={exams.filter(e => e.status === "published").length} icon={<IconActivity />} tone="success" />
        <StatCard label="مسودات" value={exams.filter(e => e.status === "draft").length} icon={<IconExam />} tone="warning" />
      </div>

      <Card>
        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : exams.length === 0 ? <p className="text-sm text-brand-silver text-center py-8">لا توجد اختبارات</p>
        : (
          <div className="space-y-2">
            {exams.map(e => (
              <div key={e.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{e.title}</p>
                  <p className="text-xs text-brand-silver mt-0.5">{new Date(e.created_at).toLocaleDateString("ar")} • {e.duration_minutes} دقيقة</p>
                </div>
                <Badge tone={e.status === "published" ? "success" : "warning"}>
                  {e.status === "published" ? "منشور" : "مسودة"}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="border-info/30 bg-info/5">
        <p className="text-xs text-brand-silver">
          ℹ️ لا يمكن للمالك الاطلاع على محتوى الأسئلة أو الإجابات الصحيحة — وهذا تصميم أمني مقصود (فصل الإدارة عن المحتوى).
        </p>
      </Card>
    </div>
  );
}
