"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { getExamById } from "@/lib/services/exams";
import { getExamAttempts, attemptStatusLabel } from "@/lib/services/attempts";

function PrintResultsPageInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [exam, setExam] = useState<any>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [e, a] = await Promise.all([getExamById(params.id), getExamAttempts(params.id)]);
      setExam(e.data);
      setAttempts((a.data ?? []).filter(x => x.status === "graded" || x.status === "submitted"));
      setLoading(false);
    })();
  }, [params.id]);

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  const submitted = attempts.filter(a => a.status === "graded" || a.status === "submitted");
  const scores = submitted.map(a => Number(a.score || 0));
  const avg = scores.length ? (scores.reduce((s, x) => s + x, 0) / scores.length).toFixed(1) : "0";
  const high = scores.length ? Math.max(...scores).toFixed(1) : "0";
  const low = scores.length ? Math.min(...scores).toFixed(1) : "0";
  const passCount = submitted.filter(a => Number(a.score || 0) >= Number(exam?.passing_marks || 0)).length;

  return (
    <div className="min-h-screen bg-white text-black p-8 print:p-0" dir="rtl">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6 print:mb-4">
          <div>
            <h1 className="text-3xl font-black">{exam?.title}</h1>
            <p className="text-sm mt-1 text-gray-600">
              {exam?.subject || "—"} • {exam?.grade_level || "—"}
            </p>
            <p className="text-xs text-gray-500 mt-1">تاريخ الطباعة: {new Date().toLocaleString("ar")}</p>
          </div>
          <div className="flex gap-2 print:hidden">
            <Button variant="secondary" onClick={() => router.back()}>رجوع</Button>
            <Button onClick={() => window.print()}>طباعة / حفظ PDF</Button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 mb-6 border-2 border-gray-300 p-4 rounded">
          <div><p className="text-xs text-gray-600">المشاركون</p><p className="text-2xl font-bold">{attempts.length}</p></div>
          <div><p className="text-xs text-gray-600">المتوسط</p><p className="text-2xl font-bold">{avg}</p></div>
          <div><p className="text-xs text-gray-600">أعلى</p><p className="text-2xl font-bold text-green-600">{high}</p></div>
          <div><p className="text-xs text-gray-600">أقل</p><p className="text-2xl font-bold text-red-600">{low}</p></div>
        </div>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-gray-200">
              <th className="border border-gray-400 p-2 text-right">#</th>
              <th className="border border-gray-400 p-2 text-right">الطالب</th>
              <th className="border border-gray-400 p-2 text-right">الدرجة</th>
              <th className="border border-gray-400 p-2 text-right">النسبة</th>
              <th className="border border-gray-400 p-2 text-right">الحالة</th>
              <th className="border border-gray-400 p-2 text-right">التسليم</th>
            </tr>
          </thead>
          <tbody>
            {submitted.map((a, i) => {
              const pct = a.total_points ? Math.round((Number(a.score || 0) / Number(a.total_points)) * 100) : 0;
              const pass = Number(a.score || 0) >= Number(exam?.passing_marks || 0);
              return (
                <tr key={a.id}>
                  <td className="border border-gray-400 p-2">{i + 1}</td>
                  <td className="border border-gray-400 p-2 font-medium">{a.student_name}</td>
                  <td className="border border-gray-400 p-2">{Number(a.score || 0)} / {Number(a.total_points || 0)}</td>
                  <td className={`border border-gray-400 p-2 font-bold ${pass ? "text-green-600" : "text-red-600"}`}>{pct}%</td>
                  <td className="border border-gray-400 p-2">{pass ? "ناجح" : "راسب"}</td>
                  <td className="border border-gray-400 p-2 text-xs">{a.submitted_at ? new Date(a.submitted_at).toLocaleString("ar") : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-4 text-center text-xs text-gray-500">
          نسبة النجاح: {submitted.length > 0 ? Math.round((passCount / submitted.length) * 100) : 0}% ({passCount} من {submitted.length})
        </div>

        <style>{`
          @media print {
            body { background: white !important; }
            @page { margin: 1cm; }
          }
        `}</style>
      </div>
    </div>
  );
}

export default function PrintResultsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <PrintResultsPageInner />
    </Suspense>
  );
}
