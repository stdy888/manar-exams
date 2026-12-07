"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { createClient } from "@/lib/supabase/client";
import { getExamQuestions, type QuestionRow } from "@/lib/services/questions";
import { IconCheckAll, IconCheck } from "@/components/ui/Icons";

interface GradingItem {
  answer_id: string;
  attempt_id: string;
  question_id: string;
  student_name: string;
  exam_title: string;
  question_text: string;
  answer_text: string;
  max_points: number;
}

export default function GradingPage() {
  const [items, setItems] = useState<GradingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState<GradingItem | null>(null);
  const [gradeValue, setGradeValue] = useState(0);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const supabase = createClient();
    const { data: answers } = await supabase
      .from("student_answers")
      .select("id, attempt_id, question_id, answer")
      .is("is_correct", null)
      .order("answered_at", { ascending: false });

    if (!answers?.length) { setItems([]); setLoading(false); return; }

    const attemptIds = [...new Set(answers.map((a: any) => a.attempt_id))];
    const questionIds = [...new Set(answers.map((a: any) => a.question_id))];

    const [{ data: attempts }, { data: questions }] = await Promise.all([
      supabase.from("exam_attempts").select("id, student_name, exam_id").in("id", attemptIds),
      supabase.from("questions").select("id, content, points").in("id", questionIds),
    ]);

    const examIds = [...new Set((attempts ?? []).map((a: any) => a.exam_id))];
    const { data: exams } = await supabase.from("exams").select("id, title").in("id", examIds);

    const result: GradingItem[] = answers.map((a: any) => {
      const att = attempts?.find((x: any) => x.id === a.attempt_id);
      const q = questions?.find((x: any) => x.id === a.question_id);
      const ex = exams?.find((x: any) => x.id === att?.exam_id);
      return {
        answer_id: a.id,
        attempt_id: a.attempt_id,
        question_id: a.question_id,
        student_name: att?.student_name || "—",
        exam_title: ex?.title || "—",
        question_text: q?.content?.text || "—",
        answer_text: typeof a.answer === "string" ? a.answer : JSON.stringify(a.answer || ""),
        max_points: Number(q?.points || 0),
      };
    });

    setItems(result);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function saveGrade() {
    if (!grading) return;
    if (gradeValue < 0 || gradeValue > grading.max_points) return alert("الدرجة خارج النطاق");
    setSaving(true);
    try {
      const res = await fetch(`/api/teacher/attempt/${grading.attempt_id}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer_id: grading.answer_id, awarded_points: gradeValue }),
      });
      const data = await res.json();
      setSaving(false);
      if (!res.ok) return alert(data.error || "فشل الحفظ");
      setGrading(null);
      load();
    } catch {
      setSaving(false);
      alert("خطأ في الاتصال");
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">التصحيح اليدوي</h1>
        <p className="text-sm text-brand-silver">الإجابات التي تحتاج تقييماً بشرياً</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="إجمالي الإجابات" value={items.length} icon={<IconCheckAll />} tone="warning" />
        <StatCard label="تحتاج تصحيح" value={items.length} icon={<IconCheckAll />} tone="danger" />
        <StatCard label="تم التصحيح" value={0} icon={<IconCheck />} tone="success" />
      </div>

      <Card>
        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : items.length === 0 ? (
          <div className="text-center py-16">
            <IconCheck className="h-12 w-12 mx-auto text-emerald-500 opacity-50 mb-3" />
            <p className="font-medium">لا توجد إجابات تحتاج تصحيحاً</p>
            <p className="text-xs text-brand-silver mt-1">جميع الإجابات مُصححة آلياً</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map(item => (
              <div key={item.answer_id} className="rounded-xl border border-border p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <p className="font-medium">{item.student_name}</p>
                    <p className="text-xs text-brand-silver">{item.exam_title}</p>
                  </div>
                  <Badge tone="warning">{item.max_points} درجة</Badge>
                </div>
                <p className="text-sm mt-2"><b>السؤال:</b> {item.question_text}</p>
                <p className="text-sm text-brand-silver mt-1"><b>الإجابة:</b> {item.answer_text}</p>
                <div className="mt-3 flex justify-end">
                  <Button size="sm" onClick={() => { setGrading(item); setGradeValue(0); }}>تصحيح</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {grading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setGrading(null)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6">
            <h3 className="text-lg font-bold mb-4">تصحيح إجابة</h3>
            <div className="space-y-3 text-sm mb-4">
              <p><b>الطالب:</b> {grading.student_name}</p>
              <p><b>السؤال:</b> {grading.question_text}</p>
              <p><b>الإجابة:</b> {grading.answer_text}</p>
            </div>
            <label className="text-sm font-medium block mb-1">الدرجة (0 - {grading.max_points})</label>
            <input type="number" min={0} max={grading.max_points} step={0.5} value={gradeValue}
              onChange={e => setGradeValue(Number(e.target.value))}
              className="h-11 w-full rounded-xl border border-border bg-surface-raised px-4 mb-4" />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setGrading(null)}>إلغاء</Button>
              <Button onClick={saveGrade} loading={saving}>حفظ الدرجة</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
