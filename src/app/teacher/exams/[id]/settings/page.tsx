"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getExamById } from "@/lib/services/exams";
import { createClient } from "@/lib/supabase/client";
import { IconArrowRight } from "@/components/ui/Icons";

function ExamSettingsPageInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [exam, setExam] = useState<any>({
    title: "", description: "", instructions: "", subject: "", grade_level: "",
    duration_minutes: 30, max_attempts: 1, passing_marks: 0,
    starts_at: "", ends_at: "", access_mode: "all",
    shuffle_questions: false, shuffle_options: false,
  });
  const [settings, setSettings] = useState<any>({
    show_result: true, show_correct_answers: false, allow_back_navigation: true,
    auto_submit: true, save_answers_automatically: true,
    randomize_questions: false, randomize_options: false, show_question_points: true,
  });

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const [{ data: e }, { data: s }] = await Promise.all([
        getExamById(params.id),
        supabase.from("exam_settings").select("*").eq("exam_id", params.id).single(),
      ]);
      setLoading(false);
      if (e) {
        setExam({
          title: e.title || "", description: e.description || "", instructions: e.instructions || "",
          subject: e.subject || "", grade_level: e.grade_level || "",
          duration_minutes: e.duration_minutes || 30, max_attempts: e.max_attempts || 1,
          passing_marks: e.passing_marks || 0,
          starts_at: e.starts_at ? e.starts_at.slice(0, 16) : "",
          ends_at: e.ends_at ? e.ends_at.slice(0, 16) : "",
          access_mode: e.access_mode || "all",
          shuffle_questions: e.shuffle_questions || false, shuffle_options: e.shuffle_options || false,
        });
      }
      if (s) setSettings(s);
    })();
  }, [params.id]);

  async function save() {
    setErr(""); setMsg("");
    if (exam.starts_at && exam.ends_at && new Date(exam.starts_at) >= new Date(exam.ends_at))
      return setErr("تاريخ النهاية يجب أن يكون بعد البداية");
    setSaving(true);
    const supabase = createClient();
    const { error: e1 } = await supabase.from("exams").update({
      title: exam.title.trim(), description: exam.description || null, instructions: exam.instructions || null,
      subject: exam.subject || null, grade_level: exam.grade_level || null,
      duration_minutes: exam.duration_minutes, max_attempts: exam.max_attempts,
      passing_marks: exam.passing_marks, access_mode: exam.access_mode,
      starts_at: exam.starts_at ? new Date(exam.starts_at).toISOString() : null,
      ends_at: exam.ends_at ? new Date(exam.ends_at).toISOString() : null,
      shuffle_questions: exam.shuffle_questions, shuffle_options: exam.shuffle_options,
      updated_at: new Date().toISOString(),
    }).eq("id", params.id);
    if (e1) { setSaving(false); return setErr(e1.message); }
    const { error: e2 } = await supabase.from("exam_settings").update({
      show_result: settings.show_result, show_correct_answers: settings.show_correct_answers,
      allow_back_navigation: settings.allow_back_navigation, auto_submit: settings.auto_submit,
      save_answers_automatically: settings.save_answers_automatically,
      randomize_questions: settings.randomize_questions, randomize_options: settings.randomize_options,
      show_question_points: settings.show_question_points,
      updated_at: new Date().toISOString(),
    }).eq("exam_id", params.id);
    setSaving(false);
    if (e2) return setErr(e2.message);
    setMsg("✓ تم حفظ الإعدادات");
    setTimeout(() => setMsg(""), 3000);
  }

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href={`/teacher/exams/${params.id}`} className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
        <div>
          <h1 className="text-2xl font-bold">إعدادات الاختبار</h1>
          <p className="text-sm text-brand-silver">تحكم كامل في كل إعدادات الاختبار</p>
        </div>
      </div>

      <Card className="space-y-4">
        <h2 className="font-semibold">المعلومات الأساسية</h2>
        <Input label="العنوان" value={exam.title} onChange={e => setExam({ ...exam, title: e.target.value })} />
        <div>
          <label className="text-sm font-medium mb-1 block">الوصف</label>
          <textarea className="w-full rounded-xl border border-border bg-surface-raised p-3 text-sm min-h-20" value={exam.description} onChange={e => setExam({ ...exam, description: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">التعليمات</label>
          <textarea className="w-full rounded-xl border border-border bg-surface-raised p-3 text-sm min-h-20" value={exam.instructions} onChange={e => setExam({ ...exam, instructions: e.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="المادة" value={exam.subject} onChange={e => setExam({ ...exam, subject: e.target.value })} />
          <Input label="الصف" value={exam.grade_level} onChange={e => setExam({ ...exam, grade_level: e.target.value })} />
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-semibold">الوقت والدرجات</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="المدة (دقائق)" type="number" min={1} value={exam.duration_minutes} onChange={e => setExam({ ...exam, duration_minutes: Number(e.target.value) })} />
          <Input label="المحاولات" type="number" min={1} value={exam.max_attempts} onChange={e => setExam({ ...exam, max_attempts: Number(e.target.value) })} />
          <Input label="درجة النجاح" type="number" min={0} value={exam.passing_marks} onChange={e => setExam({ ...exam, passing_marks: Number(e.target.value) })} />
          <div>
            <label className="text-sm font-medium mb-1 block">طريقة الوصول</label>
            <select className="h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm" value={exam.access_mode} onChange={e => setExam({ ...exam, access_mode: e.target.value })}>
              <option value="all">رابط مفتوح</option>
              <option value="code">رمز دخول</option>
            </select>
          </div>
          <Input label="بداية" type="datetime-local" value={exam.starts_at} onChange={e => setExam({ ...exam, starts_at: e.target.value })} />
          <Input label="نهاية" type="datetime-local" value={exam.ends_at} onChange={e => setExam({ ...exam, ends_at: e.target.value })} />
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold mb-3">سلوك الاختبار</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            { k: "shuffle_questions", l: "ترتيب عشوائي للأسئلة" },
            { k: "shuffle_options", l: "ترتيب عشوائي للخيارات" },
            { k: "show_result", l: "إظهار النتيجة بعد التسليم" },
            { k: "show_correct_answers", l: "إظهار الإجابات الصحيحة" },
            { k: "allow_back_navigation", l: "الرجوع للسؤال السابق" },
            { k: "auto_submit", l: "تسليم تلقائي عند انتهاء الوقت" },
            { k: "save_answers_automatically", l: "حفظ تلقائي للإجابات" },
            { k: "show_question_points", l: "إظهار درجة السؤال" },
          ].map(({ k, l }) => (
            <label key={k} className="flex items-center gap-2 rounded-lg bg-surface-raised p-3 text-sm cursor-pointer">
              <input type="checkbox" className="accent-brand-purple"
                checked={k === "shuffle_questions" || k === "shuffle_options" ? (exam as any)[k] : (settings as any)[k]}
                onChange={e => {
                  if (k === "shuffle_questions" || k === "shuffle_options") setExam({ ...exam, [k]: e.target.checked });
                  else setSettings({ ...settings, [k]: e.target.checked });
                }} />
              {l}
            </label>
          ))}
        </div>
      </Card>

      {msg && <div className="rounded-lg bg-success/10 px-4 py-3 text-sm text-success">{msg}</div>}
      {err && <div className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{err}</div>}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => router.push(`/teacher/exams/${params.id}`)}>إلغاء</Button>
        <Button onClick={save} loading={saving}>حفظ التغييرات</Button>
      </div>
    </div>
  );
}

export default function ExamSettingsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ExamSettingsPageInner />
    </Suspense>
  );
}
