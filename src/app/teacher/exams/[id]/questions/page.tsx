"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getExamQuestions, deleteQuestion, updateExamPoints, questionTypeLabel } from "@/lib/services/questions-extended";
import { IconArrowRight, IconTrash, IconPlus } from "@/components/ui/Icons";

function ManageQuestionsPageInner() {
  const params = useParams<{ id: string }>();
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const { data } = await getExamQuestions(params.id);
    setQuestions(data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, [params.id]);

  async function handleDelete(id: string) {
    if (!confirm("حذف السؤال؟")) return;
    await deleteQuestion(id);
    await updateExamPoints(params.id);
    load();
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/teacher/exams/${params.id}`} className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
          <div>
            <h1 className="text-2xl font-bold">إدارة الأسئلة</h1>
            <p className="text-sm text-brand-silver">{questions.length} سؤال</p>
          </div>
        </div>
        <Link href={`/teacher/exams/${params.id}`}>
          <Button className="gap-2"><IconPlus className="h-4 w-4" /> العودة للاختبار</Button>
        </Link>
      </div>

      <Card>
        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : questions.length === 0 ? (
          <p className="text-center py-12 text-brand-silver">لا توجد أسئلة. أضف أسئلة من صفحة الاختبار.</p>
        ) : (
          <div className="space-y-2">
            {questions.map((q, i) => (
              <div key={q.id} className="rounded-lg border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-surface-raised text-xs font-bold">{i + 1}</span>
                      <span className="text-xs text-brand-silver">{questionTypeLabel(q.question_type)} • {q.points} درجة</span>
                    </div>
                    <p className="text-sm">{q.content?.text}</p>
                  </div>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(q.id)}><IconTrash /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function ManageQuestionsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ManageQuestionsPageInner />
    </Suspense>
  );
}
