"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { getMyExams, examStatusLabel } from "@/lib/services/exams";
import { createFullQuestion, updateExamPoints, questionTypeLabel } from "@/lib/services/questions-extended";
import { getMyQuestionBank, type QuestionBankRow } from "@/lib/services/question-bank";
import { IconCheckCircle } from "@/components/ui/Icons";

function AddToExamPageInner() {
  const params = useSearchParams();
  const router = useRouter();
  const qid = params.get("qid");
  const [question, setQuestion] = useState<QuestionBankRow | null>(null);
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [qs, exs] = await Promise.all([getMyQuestionBank(), getMyExams()]);
      setQuestion((qs.data ?? []).find(q => q.id === qid) || null);
      setExams((exs.data ?? []).filter(e => e.status === "draft"));
      setLoading(false);
    })();
  }, [qid]);

  async function addToExam(examId: string) {
    if (!question) return;
    setAdding(examId);
    const { data: existingQs } = await (await import("@/lib/supabase/client")).createClient()
      .from("questions").select("id").eq("exam_id", examId);
    const position = (existingQs ?? []).length + 1;

    const { error } = await createFullQuestion({
      exam_id: examId, question_type: question.question_type as any,
      content: question.content, correct_answer: question.correct_answer,
      points: Number(question.default_points), position,
    });
    if (!error) await updateExamPoints(examId);
    setAdding(null);
    if (error) return alert(error);
    alert("✓ تمت إضافة السؤال");
    router.push(`/teacher/exams/${examId}`);
  }

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (!question) return <Card><p className="text-danger">السؤال غير موجود</p></Card>;

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">إضافة إلى اختبار</h1>
        <p className="text-sm text-brand-silver">اختر اختباراً لإضافة السؤال إليه</p>
      </div>

      <Card>
        <div className="rounded-lg bg-surface-raised p-3 mb-4">
          <p className="font-semibold">{question.title}</p>
          <p className="text-sm text-brand-silver mt-1">{question.content?.text}</p>
          <Badge tone="brand" className="mt-2">{questionTypeLabel(question.question_type)}</Badge>
        </div>
        {exams.length === 0 ? (
          <p className="text-center text-brand-silver py-8">لا توجد اختبارات مسودة. أنشئ اختباراً أولاً.</p>
        ) : (
          <div className="space-y-2">
            {exams.map(e => (
              <div key={e.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="font-medium">{e.title}</p>
                  <p className="text-xs text-brand-silver">{examStatusLabel(e.status)}</p>
                </div>
                <Button size="sm" onClick={() => addToExam(e.id)} loading={adding === e.id} className="gap-1">
                  <IconCheckCircle className="h-4 w-4" /> إضافة
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function AddToExamPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <AddToExamPageInner />
    </Suspense>
  );
}
