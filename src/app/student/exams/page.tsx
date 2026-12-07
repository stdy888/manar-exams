"use client";
import { Suspense } from "react";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

interface PublicExam {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number | null;
}

function isPublicExam(value: unknown): value is PublicExam {
  if (typeof value !== "object" || value === null) return false;
  const exam = value as Record<string, unknown>;
  return typeof exam.id === "string" &&
    typeof exam.title === "string" &&
    (exam.description === null || typeof exam.description === "string") &&
    (exam.duration_minutes === null || typeof exam.duration_minutes === "number");
}

function StudentExamsPageInner() {
  const [exams, setExams] = useState<PublicExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch("/api/public/exams");
        if (!response.ok) throw new Error("تعذر تحميل الاختبارات حالياً");
        const result: unknown = await response.json();
        if (
          typeof result !== "object" ||
          result === null ||
          !("exams" in result) ||
          !Array.isArray(result.exams) ||
          !result.exams.every(isPublicExam)
        ) {
          throw new Error("استجابة الاختبارات غير صالحة");
        }
        setExams(result.exams);
      } catch (loadError: unknown) {
        setError(loadError instanceof Error ? loadError.message : "تعذر تحميل الاختبارات حالياً");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">الاختبارات المتاحة</h1>
        <p className="text-sm text-brand-silver">اختر اختباراً للبدء.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {exams.map(e => (
          <Card key={e.id} className="flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg">{e.title}</h3>
                <Badge tone="success">متاح</Badge>
              </div>
              <p className="text-sm text-brand-silver mb-4">{e.description}</p>
            </div>
            <div className="flex justify-between items-center mt-4 border-t border-border pt-4">
              <span className="text-sm font-medium">{e.duration_minutes} دقيقة</span>
              <Link href={`/exam/${e.id}`}><Button>بدء الاختبار</Button></Link>
            </div>
          </Card>
        ))}
        {error && <p role="alert" className="text-rose-500 col-span-2">{error}</p>}
        {!error && exams.length === 0 && <p className="text-brand-silver col-span-2">لا توجد اختبارات متاحة حالياً.</p>}
      </div>
    </div>
  );
}

export default function StudentExamsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <StudentExamsPageInner />
    </Suspense>
  );
}
