"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { getExamById } from "@/lib/services/exams";
import { getExamQuestions } from "@/lib/services/questions";
import { IconArrowUpRight } from "@/components/ui/Icons";

function PreviewExamPageInner() {
  const params = useParams<{ id: string }>();
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [e, q] = await Promise.all([getExamById(params.id), getExamQuestions(params.id)]);
      setLoading(false);
      if (e.data) setExam(e.data);
      setQuestions(q.data ?? []);
    })();
  }, [params.id]);

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (!exam) return <Card><p className="text-danger">الاختبار غير موجود</p></Card>;
  if (questions.length === 0) return (
    <Card className="text-center py-12">
      <p className="text-brand-silver">لا يمكن المعاينة — أضف أسئلة أولاً.</p>
      <Link href={`/teacher/exams/${params.id}`} className="mt-4 inline-block"><Button>عودة للاختبار</Button></Link>
    </Card>
  );

  const q = questions[current];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/teacher/exams/${params.id}`} className="text-brand-silver hover:text-foreground">
            <IconArrowUpRight className="h-5 w-5 rotate-180" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">معاينة: {exam.title}</h1>
            <p className="text-xs text-brand-silver">كما يراها الطالب — لن تُنشأ محاولة فعلية</p>
          </div>
        </div>
        <Badge tone="warning">وضع معاينة</Badge>
      </div>

      <Card className="bg-brand-purple/5 border-brand-purple/30">
        <div className="text-sm space-y-1">
          <p><b>الوصف:</b> {exam.description || "—"}</p>
          <p><b>التعليمات:</b> {exam.instructions || "—"}</p>
          <p><b>المدة:</b> {exam.duration_minutes} دقيقة • <b>الدرجة:</b> {Number(exam.total_points)}</p>
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <Badge tone="brand">سؤال {current + 1} من {questions.length}</Badge>
        <span className="text-sm text-brand-silver">{q.points} درجة</span>
      </div>

      <Card>
        <p className="text-lg font-medium mb-5">{q.content.text}</p>
        <div className="space-y-2">
          {q.question_type === "mcq" && q.content.options?.map((o: any) => (
            <div key={o.id} className={`rounded-xl border p-3 text-sm ${q.correct_answer?.optionId === o.id ? "border-success/40 bg-success/5" : "border-border"}`}>
              {o.text} {q.correct_answer?.optionId === o.id && <span className="text-success text-xs mr-2">✓ الإجابة الصحيحة</span>}
            </div>
          ))}
          {q.question_type === "truefalse" && (
            <div className="grid grid-cols-2 gap-3">
              {[true, false].map(v => (
                <div key={String(v)} className={`rounded-xl border p-4 text-center ${q.correct_answer?.bool === v ? "border-success/40 bg-success/5" : "border-border"}`}>
                  {v ? "صح" : "خطأ"} {q.correct_answer?.bool === v && <span className="text-success text-xs block">✓ صحيحة</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <div className="flex justify-between items-center">
        <Button variant="secondary" disabled={current === 0} onClick={() => setCurrent(c => c - 1)}>السابق</Button>
        <div className="flex flex-wrap justify-center gap-1">
          {questions.map((_, i) => (
            <button key={i} onClick={() => setCurrent(i)}
              className={`h-8 w-8 rounded-lg text-xs font-bold ${i === current ? "bg-brand-purple text-white" : "bg-surface-raised text-brand-silver"}`}>
              {i + 1}
            </button>
          ))}
        </div>
        <Button disabled={current === questions.length - 1} onClick={() => setCurrent(c => c + 1)}>التالي</Button>
      </div>
    </div>
  );
}

export default function PreviewExamPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <PreviewExamPageInner />
    </Suspense>
  );
}
