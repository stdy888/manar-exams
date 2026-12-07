"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/layout/Logo";
import { IconClock, IconExam, IconCheckCircle, IconAlert } from "@/components/ui/Icons";

function ExamJoinPageInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const token = search.get("t");

  const [exam, setExam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    (async () => {
      const url = token ? `/api/public/exam/${id}?t=${token}` : `/api/public/exam/${id}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        setLoading(false);
        return;
      }
      setExam(data);
      setLoading(false);
    })();
  }, [id, token]);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("الاسم مطلوب (حرفان على الأقل)");
    if (exam?.requires_code && code.length < 4) return setError("رمز الدخول مطلوب");
    setStarting(true);
    setError("");

    const previousAttemptId = localStorage.getItem(`attempt_${id}`) ?? sessionStorage.getItem(`attempt_${id}`);
    const res = await fetch(`/api/public/exam/${id}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_name: name.trim(), code, attempt_id: previousAttemptId, token }),
    });
    const data = await res.json();
    setStarting(false);

    if (!res.ok) return setError(data.error);

    // تخزين بيانات الجلسة
    sessionStorage.setItem(`attempt_${id}`, data.attempt.id);
    localStorage.setItem(`attempt_${id}`, data.attempt.id);
    sessionStorage.setItem(`questions_${id}`, JSON.stringify(data.questions));
    sessionStorage.setItem(`exam_${id}`, JSON.stringify(exam));
    sessionStorage.setItem(`settings_${id}`, JSON.stringify(data.settings || {}));
    sessionStorage.setItem(`expires_${id}`, data.attempt.expires_at);

    // استئناف: تحميل الإجابات السابقة
    if (data.answers && data.answers.length > 0) {
      const answersMap: Record<string, any> = {};
      for (const a of data.answers) answersMap[a.question_id] = a.answer;
      localStorage.setItem(`answers_${id}`, JSON.stringify(answersMap));
    }

    router.push(`/exam/${id}/take`);
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" />
      </div>
    );
  }

  if (error && !exam) {
    return (
      <div className="grid min-h-screen place-items-center bg-background p-4" dir="rtl">
        <Card className="max-w-md text-center py-12">
          <IconAlert className="h-12 w-12 mx-auto text-rose-500 mb-3" />
          <p className="text-rose-500 font-medium text-lg">{error}</p>
          <p className="text-sm text-brand-silver mt-2">
            تحقق من الرابط أو تواصل مع المدرس
          </p>
          <div className="mt-6">
            <Logo size="sm" />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8" dir="rtl">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex justify-center py-4">
          <Logo />
        </div>

        {exam?.is_full && (
          <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-500 text-sm">
            <IconAlert className="h-5 w-5 shrink-0" />
            <span>تم الوصول للحد الأقصى من المشاركين. تواصل مع المدرس.</span>
          </div>
        )}

        <Card>
          <h1 className="text-2xl font-bold mb-2">{exam?.title}</h1>
          <p className="text-sm text-brand-silver mb-1">
            المدرّس: {exam?.teacher_name}
          </p>
          {exam?.subject && (
            <p className="text-sm text-brand-silver mb-4">
              {exam.subject}
              {exam.grade_level ? ` • ${exam.grade_level}` : ""}
            </p>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="rounded-xl bg-surface-raised p-3 text-center">
              <IconClock className="h-4 w-4 mx-auto text-brand-purple mb-1" />
              <p className="text-lg font-bold">{exam?.duration_minutes}</p>
              <p className="text-xs text-brand-silver">دقيقة</p>
            </div>
            <div className="rounded-xl bg-surface-raised p-3 text-center">
              <IconExam className="h-4 w-4 mx-auto text-brand-purple mb-1" />
              <p className="text-lg font-bold">{exam?.questions_count}</p>
              <p className="text-xs text-brand-silver">سؤال</p>
            </div>
            <div className="rounded-xl bg-surface-raised p-3 text-center">
              <IconCheckCircle className="h-4 w-4 mx-auto text-brand-purple mb-1" />
              <p className="text-lg font-bold">{Number(exam?.total_points || 0)}</p>
              <p className="text-xs text-brand-silver">درجة</p>
            </div>
            <div className="rounded-xl bg-surface-raised p-3 text-center">
              <p className="text-lg font-bold">
                {exam?.attempts_count}/{exam?.max_attempts}
              </p>
              <p className="text-xs text-brand-silver">مشارك</p>
            </div>
          </div>

          {exam?.instructions && (
            <div className="rounded-xl border border-brand-purple/20 bg-brand-purple/5 p-4 mb-6">
              <p className="text-sm font-semibold mb-2">تعليمات الاختبار:</p>
              <p className="text-sm text-brand-silver whitespace-pre-wrap leading-relaxed">
                {exam.instructions}
              </p>
            </div>
          )}

          <form onSubmit={start} className="space-y-4">
            <Input
              label="اسمك الكامل *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اكتب اسمك الكامل كما يظهر في كشف الطلاب"
              required
            />

            {exam?.requires_code && (
              <Input
                label="رمز الدخول *"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="أدخل الرمز الذي أعطاك إياه المدرس"
              />
            )}

            {error && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-sm text-rose-500">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={starting}
              disabled={exam?.is_full}
            >
              {exam?.is_full ? "الاختبار ممتلئ" : "بدء الاختبار"}
            </Button>

            <p className="text-center text-xs text-brand-silver">
              بالدخول أنت تقر بأنك ستؤدي الاختبار بنزاهة واحترام.
            </p>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function ExamJoinPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ExamJoinPageInner />
    </Suspense>
  );
}
