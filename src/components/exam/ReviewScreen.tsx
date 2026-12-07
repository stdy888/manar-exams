"use client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconCheck, IconAlert, IconArrowLeft } from "@/components/ui/Icons";

export function ReviewScreen({ questions, answers, markedForReview, onNavigate, onConfirmSubmit, submitting }: {
  questions: any[];
  answers: Record<string, any>;
  markedForReview: Set<string>;
  onNavigate: (idx: number) => void;
  onConfirmSubmit: () => void;
  submitting: boolean;
}) {
  const answered = questions.filter(q => answers[q.id] !== undefined).length;
  const unanswered = questions.length - answered;
  const markedCount = markedForReview.size;

  return (
    <div className="min-h-screen bg-background p-4" dir="rtl">
      <div className="mx-auto max-w-3xl space-y-4">
        <div>
          <h1 className="text-2xl font-bold">مراجعة الإجابات</h1>
          <p className="text-sm text-brand-silver mt-1">راجع حالتك قبل تسليم الاختبار</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Card className="text-center py-4">
            <p className="text-2xl font-bold text-emerald-500">{answered}</p>
            <p className="text-xs text-brand-silver mt-1">مُجابة</p>
          </Card>
          <Card className="text-center py-4">
            <p className="text-2xl font-bold text-rose-500">{unanswered}</p>
            <p className="text-xs text-brand-silver mt-1">غير مُجابة</p>
          </Card>
          <Card className="text-center py-4">
            <p className="text-2xl font-bold text-amber-500">{markedCount}</p>
            <p className="text-xs text-brand-silver mt-1">للمراجعة</p>
          </Card>
        </div>

        {unanswered > 0 && (
          <div className="flex items-center gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500">
            <IconAlert className="h-5 w-5 shrink-0" />
            <span>لديك {unanswered} سؤال بدون إجابة. يمكنك العودة إليها.</span>
          </div>
        )}

        <Card>
          <h2 className="font-semibold mb-3">جميع الأسئلة</h2>
          <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
            {questions.map((q, i) => {
              const isAns = answers[q.id] !== undefined;
              const isMarked = markedForReview.has(q.id);
              return (
                <button key={q.id} onClick={() => onNavigate(i)}
                  className={`relative h-11 rounded-lg text-sm font-bold transition-all ${isAns ? "bg-emerald-500/20 text-emerald-500" : "bg-rose-500/20 text-rose-500"}`}>
                  {i + 1}
                  {isMarked && <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-amber-500 border-2 border-background" />}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex justify-center gap-4 text-xs text-brand-silver">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-500" />مجاب</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-rose-500" />فارغ</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-amber-500" />للمراجعة</span>
          </div>
        </Card>

        <div className="flex gap-2 pt-2">
          <Button variant="secondary" onClick={() => onNavigate(0)} className="flex-1 gap-1">
            <IconArrowLeft /> العودة للأسئلة
          </Button>
          <Button onClick={onConfirmSubmit} loading={submitting} variant="success" className="flex-1 gap-1">
            <IconCheck /> تسليم الاختبار
          </Button>
        </div>
      </div>
    </div>
  );
}
