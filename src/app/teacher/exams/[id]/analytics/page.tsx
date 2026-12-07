"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { getExamById } from "@/lib/services/exams";
import { getExamQuestions, questionTypeLabel } from "@/lib/services/questions-extended";
import { getExamAttempts, getAttemptAnswers } from "@/lib/services/attempts";
import { IconArrowRight, IconBarChart, IconUsers, IconCheckCircle, IconAlert } from "@/components/ui/Icons";

function ExamAnalyticsPageInner() {
  const params = useParams<{ id: string }>();
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [qStats, setQStats] = useState<Record<string, { correct: number; wrong: number; blank: number }>>({});

  useEffect(() => {
    (async () => {
      const [e, q, a] = await Promise.all([
        getExamById(params.id), getExamQuestions(params.id), getExamAttempts(params.id),
      ]);
      setExam(e.data); setQuestions(q.data ?? []); setAttempts(a.data ?? []);
      setLoading(false);

      // تحليل الأسئلة
      setAnalyzing(true);
      const stats: Record<string, { correct: number; wrong: number; blank: number }> = {};
      for (const qq of (q.data ?? [])) stats[qq.id] = { correct: 0, wrong: 0, blank: 0 };
      
      for (const att of (a.data ?? [])) {
        if (att.status !== "graded" && att.status !== "submitted") continue;
        const { data: answers } = await getAttemptAnswers(att.id);
        for (const ans of (answers ?? [])) {
          if (!stats[ans.question_id]) continue;
          if (ans.answer == null) stats[ans.question_id].blank++;
          else if (ans.is_correct === true) stats[ans.question_id].correct++;
          else stats[ans.question_id].wrong++;
        }
      }
      setQStats(stats);
      setAnalyzing(false);
    })();
  }, [params.id]);

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  const completed = attempts.filter(a => a.status === "graded" || a.status === "submitted");
  const scores = completed.map(a => Number(a.score || 0));
  const avg = scores.length ? scores.reduce((s, x) => s + x, 0) / scores.length : 0;
  const distribution = [0, 0, 0, 0, 0]; // 5 buckets
  for (const s of scores) {
    const pct = exam ? (s / Number(exam.total_points)) * 100 : 0;
    const idx = Math.min(4, Math.floor(pct / 20));
    distribution[idx]++;
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href={`/teacher/exams/${params.id}`} className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
        <div>
          <h1 className="text-2xl font-bold">تحليلات الأداء</h1>
          <p className="text-sm text-brand-silver">{exam?.title}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="المشاركون" value={attempts.length} icon={<IconUsers />} />
        <StatCard label="مكتملون" value={completed.length} icon={<IconCheckCircle />} tone="success" />
        <StatCard label="متوسط الدرجة" value={avg.toFixed(1)} icon={<IconBarChart />} tone="brand" />
        <StatCard label="الأسئلة" value={questions.length} icon={<IconBarChart />} tone="warning" />
      </div>

      <Card>
        <h2 className="font-semibold mb-4">توزيع الدرجات</h2>
        <div className="space-y-3">
          {distribution.map((count, i) => {
            const labels = ["0-20%", "20-40%", "40-60%", "60-80%", "80-100%"];
            const maxCount = Math.max(...distribution, 1);
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs text-brand-silver w-16 shrink-0">{labels[i]}</span>
                <div className="flex-1 h-6 rounded-full bg-surface-raised overflow-hidden">
                  <div className={`h-full transition-all ${i < 2 ? "bg-rose-500" : i < 4 ? "bg-amber-500" : "bg-emerald-500"}`}
                    style={{ width: `${(count / maxCount) * 100}%` }} />
                </div>
                <span className="text-sm font-medium w-8 text-left tabular-nums">{count}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold mb-4">صعوبة الأسئلة</h2>
        {analyzing ? <div className="text-center py-8 text-brand-silver text-sm">جارٍ التحليل...</div>
        : questions.length === 0 ? <p className="text-sm text-brand-silver">لا توجد أسئلة</p>
        : (
          <div className="space-y-2">
            {questions.map((qq, i) => {
              const st = qStats[qq.id] || { correct: 0, wrong: 0, blank: 0 };
              const total = st.correct + st.wrong + st.blank;
              const correctPct = total > 0 ? Math.round((st.correct / total) * 100) : 0;
              const difficulty = correctPct >= 70 ? "success" : correctPct >= 40 ? "warning" : "danger";
              return (
                <div key={qq.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-surface-raised text-xs font-bold">{i + 1}</span>
                      <Badge tone="gray">{questionTypeLabel(qq.question_type)}</Badge>
                    </div>
                    <Badge tone={difficulty}>{correctPct}% صحيح</Badge>
                  </div>
                  <p className="text-sm text-brand-silver line-clamp-2">{qq.content.text}</p>
                  <div className="mt-2 flex items-center gap-4 text-xs text-brand-silver">
                    <span className="text-emerald-500">✓ {st.correct}</span>
                    <span className="text-rose-500">✗ {st.wrong}</span>
                    <span className="text-brand-silver">— {st.blank}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function ExamAnalyticsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ExamAnalyticsPageInner />
    </Suspense>
  );
}
