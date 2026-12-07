"use client";
import { Suspense } from "react";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/Table";
import { Input } from "@/components/ui/Input";
import { getExamById } from "@/lib/services/exams";
import { getExamAttempts, attemptStatusLabel, attemptStatusTone, type AttemptRow } from "@/lib/services/attempts";
import { IconArrowRight, IconSearch, IconDownload, IconCheckAll, IconCheck, IconBarChart, IconUsers } from "@/components/ui/Icons";
import { createClient } from "@/lib/supabase/client";

function ExamResultsPageInner() {
  const params = useParams<{ id: string }>();
  const [exam, setExam] = useState<any>(null);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [approving, setApproving] = useState(false);

  async function load() {
    setLoading(true);
    const [e, a] = await Promise.all([getExamById(params.id), getExamAttempts(params.id)]);
    if (e.data) setExam(e.data);
    setAttempts(a.data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, [params.id]);

  const filtered = useMemo(() => attempts.filter(a => a.student_name.includes(q)), [attempts, q]);

  const submitted = attempts.filter(a => a.status === "submitted" || a.status === "graded");
  const scores = submitted.map(a => Number(a.score || 0));
  const avg = scores.length ? (scores.reduce((s, x) => s + x, 0) / scores.length).toFixed(1) : "0";
  const high = scores.length ? Math.max(...scores).toFixed(1) : "0";
  const low = scores.length ? Math.min(...scores).toFixed(1) : "0";
  const passCount = exam ? submitted.filter(a => Number(a.score || 0) >= Number(exam.passing_marks || 0)).length : 0;
  const passRate = submitted.length ? Math.round((passCount / submitted.length) * 100) : 0;

  async function approveAll() {
    if (!confirm(`اعتماد جميع النتائج المكتملة (${submitted.filter(a => a.status === "submitted").length})؟`)) return;
    setApproving(true);
    const supabase = createClient();
    const toApprove = submitted.filter(a => a.status === "submitted").map(a => a.id);
    if (toApprove.length > 0) {
      await supabase.from("exam_attempts").update({ status: "graded" }).in("id", toApprove);
    }
    setApproving(false);
    load();
  }

  function exportCSV() {
    const headers = ["الطالب", "الدرجة", "الدرجة الكلية", "النسبة", "الحالة", "التسليم"];
    const rows = filtered.map(a => [
      a.student_name,
      Number(a.score || 0),
      Number(a.total_points || 0),
      a.total_points ? Math.round((Number(a.score || 0) / Number(a.total_points)) * 100) + "%" : "—",
      attemptStatusLabel(a.status),
      a.submitted_at ? new Date(a.submitted_at).toLocaleString("ar") : "—",
    ]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `results_${params.id}_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/teacher/exams/${params.id}`} className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
          <div>
            <h1 className="text-2xl font-bold">النتائج</h1>
            <p className="text-sm text-brand-silver">{exam?.title}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={exportCSV} className="gap-2"><IconDownload className="h-4 w-4" /> تصدير CSV</Button>
          <Link href={`/teacher/exams/${params.id}/results/print`}><Button size="sm" variant="secondary" className="gap-2">طباعة / PDF</Button></Link>
          <Button size="sm" onClick={approveAll} loading={approving} className="gap-2"><IconCheckAll className="h-4 w-4" /> اعتماد الكل</Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="المشاركون" value={attempts.length} icon={<IconUsers />} />
        <StatCard label="متوسط الدرجات" value={avg} icon={<IconBarChart />} tone="brand" />
        <StatCard label="أعلى درجة" value={high} icon={<IconCheck />} tone="success" />
        <StatCard label="أقل درجة" value={low} icon={<IconBarChart />} tone="warning" />
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="font-semibold">توزيع النتائج</p>
            <p className="text-xs text-brand-silver mt-1">نسبة النجاح: {passRate}% ({passCount} من {submitted.length})</p>
          </div>
        </div>
        <div className="h-3 rounded-full bg-surface-raised overflow-hidden">
          <div className="h-full bg-gradient-to-l from-brand-purple to-emerald-500 transition-all duration-500" style={{ width: `${passRate}%` }} />
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="max-w-sm w-full relative">
            <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
            <Input placeholder="بحث باسم الطالب..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
          </div>
          <p className="text-sm text-brand-silver">{filtered.length} نتيجة</p>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <IconBarChart className="h-14 w-14 mx-auto text-brand-silver opacity-30 mb-3" />
            <p className="font-medium">لا توجد محاولات بعد</p>
            <p className="text-xs text-brand-silver mt-1">سيظهر هنا الطلاب عند بدء الاختبار</p>
          </div>
        ) : (
          <DataTable
            columns={[
              { key: "student_name", header: "الطالب" },
              { key: "score", header: "الدرجة", render: a => <span className="font-medium tabular-nums">{Number(a.score || 0)} / {Number(a.total_points || 0)}</span> },
              { key: "pct", header: "النسبة", render: a => a.total_points ? <Badge tone={Number(a.score || 0) >= (exam?.passing_marks || 0) ? "success" : "danger"}>{Math.round((Number(a.score || 0) / Number(a.total_points)) * 100)}%</Badge> : "—" },
              { key: "status", header: "الحالة", render: a => <Badge tone={attemptStatusTone(a.status)}>{attemptStatusLabel(a.status)}</Badge> },
              { key: "submitted_at", header: "التسليم", render: a => a.submitted_at ? new Date(a.submitted_at).toLocaleDateString("ar") : "—" },
              { key: "actions", header: "", render: a => (
                <Link href={`/teacher/exams/${params.id}/attempts/${a.id}`}>
                  <Button size="sm" variant="ghost">عرض</Button>
                </Link>
              ) },
            ]}
            data={filtered}
          />
        )}
      </Card>
    </div>
  );
}

export default function ExamResultsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ExamResultsPageInner />
    </Suspense>
  );
}
