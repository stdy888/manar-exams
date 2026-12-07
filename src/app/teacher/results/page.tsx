"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/Table";
import { getMyExams, examStatusLabel, examStatusTone } from "@/lib/services/exams";
import { IconBarChart, IconArrowRight } from "@/components/ui/Icons";
import type { ExamRow } from "@/types/db";

export default function ResultsPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await getMyExams();
      setExams((data ?? []).filter(e => e.status === "published" || e.status === "closed"));
      setLoading(false);
    })();
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">النتائج والتقارير</h1>
        <p className="text-sm text-brand-silver">اعرض نتائج كل اختبار واعتمدها</p>
      </div>

      {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
      : exams.length === 0 ? (
        <Card className="text-center py-16">
          <IconBarChart className="h-12 w-12 mx-auto text-brand-silver opacity-40 mb-3" />
          <p className="font-medium">لا توجد نتائج بعد</p>
          <p className="text-xs text-brand-silver mt-1">انشر اختباراً واجمع المحاولات</p>
        </Card>
      ) : (
        <Card>
          <DataTable
            columns={[
              { key: "title", header: "الاختبار" },
              { key: "subject", header: "المادة", render: e => e.subject || "—" },
              { key: "status", header: "الحالة", render: e => <Badge tone={examStatusTone(e.status)}>{examStatusLabel(e.status)}</Badge> },
              { key: "actions", header: "", render: e => (
                <Link href={`/teacher/exams/${e.id}/attempts`}>
                  <Button size="sm" variant="ghost" className="gap-1">عرض النتائج <IconArrowRight /></Button>
                </Link>
              ) },
            ]}
            data={exams}
          />
        </Card>
      )}
    </div>
  );
}
