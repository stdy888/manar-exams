"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/layout/Logo";

function ResumePageInner() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const token = search.get("t");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [exam, setExam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    (async () => {
      const url = token ? `/api/public/exam/${id}?t=${token}` : `/api/public/exam/${id}`;
      const res = await fetch(url);
      const data = await res.json();
      setLoading(false);
      if (res.ok) setExam(data);
      else setError(data.error);
    })();
  }, [id, token]);

  async function resume(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("الاسم مطلوب");
    if (exam?.requires_code && !code) return setError("رمز الدخول مطلوب");
    setStarting(true); setError("");

    const previousAttemptId = localStorage.getItem(`attempt_${id}`) ?? sessionStorage.getItem(`attempt_${id}`);
    const res = await fetch(`/api/public/exam/${id}/start`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_name: name.trim(), code, attempt_id: previousAttemptId, token }),
    });
    const data = await res.json();
    setStarting(false);
    if (!res.ok) return setError(data.error);

    sessionStorage.setItem(`attempt_${id}`, data.attempt.id);
    localStorage.setItem(`attempt_${id}`, data.attempt.id);
    sessionStorage.setItem(`questions_${id}`, JSON.stringify(data.questions));
    sessionStorage.setItem(`exam_${id}`, JSON.stringify(exam));
    sessionStorage.setItem(`settings_${id}`, JSON.stringify(data.settings || {}));
    sessionStorage.setItem(`expires_${id}`, data.attempt.expires_at);
    if (data.answers && data.answers.length > 0) {
      const answersMap: Record<string, any> = {};
      for (const a of data.answers) answersMap[a.question_id] = a.answer;
      localStorage.setItem(`answers_${id}`, JSON.stringify(answersMap));
    }
    router.push(`/exam/${id}/take`);
  }

  if (loading) return <div className="grid min-h-screen place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="min-h-screen bg-background p-4" dir="rtl">
      <div className="mx-auto max-w-md space-y-4 py-12">
        <div className="flex justify-center"><Logo /></div>
        <Card>
          <h1 className="text-xl font-bold mb-2">استئناف المحاولة</h1>
          <p className="text-sm text-brand-silver mb-4">إذا كانت لديك محاولة جارية، أدخل اسمك لاستئنافها.</p>
          <form onSubmit={resume} className="space-y-3">
            <Input label="اسمك *" value={name} onChange={e => setName(e.target.value)} />
            {exam?.requires_code && <Input label="رمز الدخول *" value={code} onChange={e => setCode(e.target.value)} />}
            {error && <p className="text-sm text-rose-500">{error}</p>}
            <Button type="submit" className="w-full" loading={starting}>استئناف / بدء</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function ResumePage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ResumePageInner />
    </Suspense>
  );
}
