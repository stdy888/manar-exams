"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { getMyExams, examStatusLabel, examStatusTone } from "@/lib/services/exams";
import { getExamAttempts, attemptStatusLabel, attemptStatusTone } from "@/lib/services/attempts";
import { IconActivity, IconRefresh, IconArrowRight } from "@/components/ui/Icons";
import type { ExamRow } from "@/types/db";

export default function MonitoringPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const { data } = await getMyExams();
    setLoading(false);
    setExams((data ?? []).filter(e => e.status === "published"));
  }
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">المراقبة الحية</h1>
          <p className="text-sm text-brand-silver">تابع اختباراتك النشطة والطلاب الذين يجرونها</p>
        </div>
        <Button variant="secondary" size="sm" onClick={load} className="gap-2"><IconRefresh /> تحديث</Button>
      </div>

      {exams.length === 0 ? (
        <Card className="text-center py-16">
          <IconActivity className="h-12 w-12 mx-auto text-brand-silver opacity-40 mb-3" />
          <p className="font-medium">لا توجد اختبارات منشورة حالياً</p>
          <p className="text-xs text-brand-silver mt-1">انشر اختباراً لبدء المراقبة</p>
          <Link href="/teacher/exams"><Button className="mt-4">إلى اختباراتي</Button></Link>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {exams.map(e => (
            <Link key={e.id} href={`/teacher/exams/${e.id}/attempts`}>
              <Card className="hover:border-brand-purple/50 transition cursor-pointer">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-xs text-brand-silver mt-1">{e.subject || "بدون مادة"}</p>
                  </div>
                  <Badge tone={examStatusTone(e.status)}>{examStatusLabel(e.status)}</Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-brand-silver">
                  <span>مدة: {e.duration_minutes} دقيقة</span>
                  <span className="flex items-center gap-1 text-brand-purple">مراقبة <IconArrowRight /></span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
