"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Logo } from "@/components/layout/Logo";
import { createClient } from "@/lib/supabase/client";
import { IconCheckCircle, IconAlert } from "@/components/ui/Icons";

function ResultPageInner() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const score = search.get("score");
  const [exam, setExam] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [attemptId, setAttemptId] = useState("");
  const [attempt, setAttempt] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const [{ data: e }, { data: s }] = await Promise.all([
        supabase.from("exams").select("title, total_points, passing_marks, description").eq("id", id).single(),
        supabase.from("exam_settings").select("show_result, show_correct_answers").eq("exam_id", id).single(),
      ]);
      setExam(e);
      setSettings(s);
      
      // نحاول إيجاد أحدث محاولة لهذا الاختبار بالاسم من localStorage (اختياري)
      const lastAttempt = localStorage.getItem(`last_attempt_${id}`);
      if (lastAttempt) {
        setAttemptId(lastAttempt);
        const { data: att } = await supabase.from("exam_attempts")
          .select("id, student_name, score, total_points, submitted_at, status").eq("id", lastAttempt).single();
        setAttempt(att);
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <div className="grid min-h-screen place-items-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  const total = Number(exam?.total_points || attempt?.total_points || 0);
  const myScore = score != null ? Number(score) : Number(attempt?.score || 0);
  const pct = total > 0 ? Math.round((myScore / total) * 100) : 0;
  const pass = total > 0 && myScore >= Number(exam?.passing_marks || 0);
  const showResult = settings?.show_result !== false;

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8" dir="rtl">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="flex justify-center py-4"><Logo /></div>
        <Card className="text-center">
          <div className={`mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full ${pass ? "bg-emerald-500/15 text-emerald-500" : "bg-brand-purple/15 text-brand-purple"}`}>
            <IconCheckCircle className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold">تم تسليم الاختبار بنجاح</h1>
          <p className="text-sm text-brand-silver mt-1">{exam?.title}</p>
          {attempt?.student_name && <p className="text-xs text-brand-silver mt-0.5">{attempt.student_name}</p>}

          {!showResult && (
            <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-500 text-sm">
              <IconAlert className="h-5 w-5 mx-auto mb-2" />
              النتيجة ستكون متاحة بعد اعتماد المدرس.
            </div>
          )}

          {showResult && total > 0 && (
            <>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-surface-raised p-4">
                  <p className="text-3xl font-black text-brand-purple tabular-nums">{myScore}</p>
                  <p className="text-xs text-brand-silver mt-1">من {total}</p>
                </div>
                <div className="rounded-xl bg-surface-raised p-4">
                  <p className={`text-3xl font-black tabular-nums ${pass ? "text-emerald-500" : "text-rose-500"}`}>{pct}%</p>
                  <p className="text-xs text-brand-silver mt-1">النسبة</p>
                </div>
              </div>
              <div className="mt-4 h-3 rounded-full bg-surface-raised overflow-hidden">
                <div className={`h-full transition-all duration-700 ${pass ? "bg-emerald-500" : "bg-brand-purple"}`} style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-3 flex justify-center">
                <Badge tone={pass ? "success" : "warning"}>{pass ? "✓ ناجح" : "بحاجة لتحسين"}</Badge>
              </div>
            </>
          )}

          <p className="mt-6 text-xs text-brand-silver">
            شكراً لأدائك الاختبار. احتفظ بصفحة النتيجة للمراجعة.
          </p>

          <Link href="/" className="block mt-6">
            <Button variant="secondary" className="w-full">العودة للرئيسية</Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}

export default function ResultPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ResultPageInner />
    </Suspense>
  );
}
