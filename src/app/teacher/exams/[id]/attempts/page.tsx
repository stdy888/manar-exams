"use client";
import { Suspense } from "react";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/Table";
import { getExamAttempts, attemptStatusLabel, attemptStatusTone, type AttemptRow } from "@/lib/services/attempts";
import { IconDownload } from "@/components/ui/Icons";
import { getExamById } from "@/lib/services/exams";
import { IconArrowUpRight, IconSearch } from "@/components/ui/Icons";
import { Input } from "@/components/ui/Input";

function ExamAttemptsPageInner() {
  const params = useParams<{ id: string }>();
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [examTitle, setExamTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const [a, e] = await Promise.all([
        getExamAttempts(params.id),
        getExamById(params.id),
      ]);
      setLoading(false);
      if (a.error) return setError(a.error);
      setAttempts(a.data ?? []);
      if (e.data) setExamTitle(e.data.title);
    })();
  }, [params.id]);

  const filtered = useMemo(() =>
    attempts.filter(a => a.student_name.toLowerCase().includes(q.toLowerCase())), [attempts, q]);

  const submitted = attempts.filter(a => a.status === "submitted" || a.status === "graded");
  const scores = submitted.map(a => Number(a.score || 0));
  const avg = scores.length ? (scores.reduce((s, x) => s + x, 0) / scores.length).toFixed(1) : "0";
  const high = scores.length ? Math.max(...scores).toFixed(1) : "0";
  const low = scores.length ? Math.min(...scores).toFixed(1) : "0";

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/teacher/exams/${params.id}`} className="text-brand-silver hover:text-foreground">
          <IconArrowUpRight className="h-5 w-5 rotate-180" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">المحاولات والنتائج</h1>
          <p className="text-sm text-brand-silver">{examTitle}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="إجمالي المحاولات" value={attempts.length} />
        <StatCard label="متوسط الدرجات" value={avg} tone="brand" />
        <StatCard label="أعلى درجة" value={high} tone="success" />
        <StatCard label="أقل درجة" value={low} tone="warning" />
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="max-w-sm w-full relative">
            <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
            <Input placeholder="ابحث باسم الطالب..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
          </div>
          <Button variant="secondary" size="sm" className="gap-2" onClick={() => exportAttemptsCSV(filtered, examTitle)}>
            <IconDownload className="h-4 w-4" /> تصدير CSV
          </Button>
        </div>
        <div className="hidden">
          <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
          <Input placeholder="ابحث باسم الطالب..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
        </div>
        {error ? <p className="text-danger">{error}</p> : (
          <DataTable
            columns={[
              { key: "student_name", header: "الطالب" },
              { key: "status", header: "الحالة", render: a => <Badge tone={attemptStatusTone(a.status)}>{attemptStatusLabel(a.status)}</Badge> },
              { key: "score", header: "الدرجة", render: a => a.score != null ? `${Number(a.score)} / ${Number(a.total_points || 0)}` : "—" },
              { key: "started_at", header: "البداية", render: a => new Date(a.started_at).toLocaleDateString("ar") },
              { key: "actions", header: "", render: a => (
                <Link href={`/teacher/exams/${params.id}/attempts/${a.id}`}>
                  <Button size="sm" variant="ghost">عرض</Button>
                </Link>
              ) },
            ]}
            data={filtered}
            empty="لا توجد محاولات بعد. سيظهر هنا الطلاب عند بدء الاختبار."
          />
        )}
      </Card>
    </div>
  );
}

// معاونتا التصدير - تُستدعيان من الزر


function exportAttemptsCSV(attempts: any[], examTitle: string) {
  const headers = ["الطالب", "الحالة", "الدرجة", "الدرجة الكلية", "بداية", "تسليم"];
  const rows = attempts.map(a => [
    a.student_name,
    a.status === "graded" ? "مصححة" : a.status === "submitted" ? "مسلمة" : a.status === "in_progress" ? "جارية" : a.status,
    Number(a.score || 0),
    Number(a.total_points || 0),
    a.started_at ? new Date(a.started_at).toLocaleString("ar") : "",
    a.submitted_at ? new Date(a.submitted_at).toLocaleString("ar") : "",
  ]);
  const csv = "\uFEFF" + [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${examTitle}_${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ExamAttemptsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ExamAttemptsPageInner />
    </Suspense>
  );
}
