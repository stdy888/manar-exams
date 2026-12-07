"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { getMyExams, examStatusLabel, examStatusTone } from "@/lib/services/exams";
import { createClient } from "@/lib/supabase/client";
import { IconSearch, IconPlus, IconExam, IconRefresh, IconEye, IconEdit, IconCopy, IconTrash, IconArrowRight } from "@/components/ui/Icons";
import type { ExamRow } from "@/types/db";

const FILTERS = [
  { k: "all", l: "الكل" },
  { k: "draft", l: "مسودات" },
  { k: "published", l: "منشورة" },
  { k: "closed", l: "منتهية" },
];

export default function ExamsPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");

  async function load() {
    setLoading(true); setError("");
    const { data, error } = await getMyExams();
    setLoading(false);
    if (error) setError(error); else setExams(data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function deleteExam(id: string) {
    if (!confirm("حذف الاختبار نهائياً؟")) return;
    const supabase = createClient();
    await supabase.from("questions").delete().eq("exam_id", id);
    await supabase.from("exams").delete().eq("id", id);
    load();
  }

  const filtered = useMemo(() => {
    return exams.filter(e => {
      const matchQ = e.title.toLowerCase().includes(q.toLowerCase()) || (e.subject || "").includes(q);
      const matchF = filter === "all" || e.status === filter;
      return matchQ && matchF;
    });
  }, [exams, q, filter]);

  const stats = {
    total: exams.length,
    draft: exams.filter(e => e.status === "draft").length,
    published: exams.filter(e => e.status === "published").length,
    closed: exams.filter(e => e.status === "closed").length,
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">اختباراتي</h1>
          <p className="mt-1 text-sm text-brand-silver">إدارة جميع اختباراتك ومتابعة حالاتها</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={load} className="gap-2"><IconRefresh className="h-4 w-4" /> تحديث</Button>
          <Link href="/teacher/exams/new"><Button className="gap-2"><IconPlus className="h-4 w-4" /> إنشاء اختبار</Button></Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="إجمالي الاختبارات" value={stats.total} icon={<IconExam />} />
        <StatCard label="مسودات" value={stats.draft} icon={<IconEdit />} tone="warning" />
        <StatCard label="منشورة" value={stats.published} icon={<IconEye />} tone="success" />
        <StatCard label="منتهية" value={stats.closed} icon={<IconArrowRight />} tone="danger" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="relative flex-1 min-w-[200px]">
            <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
            <Input placeholder="ابحث بالعنوان أو المادة..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
          </div>
          <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-surface-raised">
            {FILTERS.map(f => (
              <button key={f.k} onClick={() => setFilter(f.k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${filter === f.k ? "bg-brand-purple text-white shadow" : "text-brand-silver hover:text-foreground"}`}>
                {f.l}
              </button>
            ))}
          </div>
          <div className="flex gap-1 p-1 rounded-xl bg-surface-raised">
            <button onClick={() => setView("grid")}
              className={`px-3 py-1.5 rounded-lg text-xs transition-all ${view === "grid" ? "bg-surface text-foreground shadow" : "text-brand-silver"}`}>شبكة</button>
            <button onClick={() => setView("list")}
              className={`px-3 py-1.5 rounded-lg text-xs transition-all ${view === "list" ? "bg-surface text-foreground shadow" : "text-brand-silver"}`}>قائمة</button>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="rounded-xl border border-border bg-surface p-4 animate-pulse">
                <div className="h-4 bg-surface-raised rounded w-3/4 mb-3" />
                <div className="h-3 bg-surface-raised rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-danger mb-3">{error}</p>
            <Button onClick={load}>إعادة المحاولة</Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <IconExam className="h-14 w-14 mx-auto text-brand-silver opacity-30 mb-3" />
            <p className="font-medium">{exams.length === 0 ? "لم تبدأ رحلتك مع الاختبارات بعد" : "لا نتائج مطابقة"}</p>
            <p className="text-xs text-brand-silver mt-1">{exams.length === 0 ? "أنشئ أول اختبار لك وابدأ الاستخدام" : "جرّب تعديل البحث"}</p>
            {exams.length === 0 && (
              <Link href="/teacher/exams/new"><Button className="mt-5 gap-2"><IconPlus className="h-4 w-4" /> إنشاء أول اختبار</Button></Link>
            )}
          </div>
        ) : view === "grid" ? (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map(e => (
              <div key={e.id} className="group relative rounded-xl border border-border bg-surface p-4 transition-all duration-200 hover:border-brand-purple/50 hover:shadow-lg hover:-translate-y-0.5">
                <Link href={`/teacher/exams/${e.id}`} className="block">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="font-semibold line-clamp-1 flex-1">{e.title}</p>
                    <Badge tone={examStatusTone(e.status)}>{examStatusLabel(e.status)}</Badge>
                  </div>
                  <p className="text-xs text-brand-silver mb-3">{e.subject || "بدون مادة"}</p>
                  <div className="grid grid-cols-3 gap-2 text-xs text-brand-silver border-t border-border pt-3">
                    <div><span className="text-foreground font-medium block">{e.duration_minutes || 0}د</span>المدة</div>
                    <div><span className="text-foreground font-medium block">{e.max_attempts}</span>محاولات</div>
                    <div><span className="text-foreground font-medium block">{Number(e.total_points)}</span>درجة</div>
                  </div>
                </Link>
                <div className="mt-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link href={`/teacher/exams/${e.id}/preview`} className="flex-1"><Button size="sm" variant="ghost" className="w-full">معاينة</Button></Link>
                  <Button size="sm" variant="ghost" onClick={(ev) => { ev.preventDefault(); deleteExam(e.id); }}>حذف</Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map(e => (
              <Link key={e.id} href={`/teacher/exams/${e.id}`} className="block py-3 hover:bg-surface-raised/50 -mx-2 px-2 rounded-lg transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{e.title}</p>
                    <p className="text-xs text-brand-silver mt-0.5">{e.subject || "بدون مادة"} • {e.duration_minutes}د • {Number(e.total_points)} درجة</p>
                  </div>
                  <Badge tone={examStatusTone(e.status)}>{examStatusLabel(e.status)}</Badge>
                  <IconArrowRight className="text-brand-silver" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
