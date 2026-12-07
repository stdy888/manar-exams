"use client";
import { Modal } from "@/components/ui/Modal";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createExam } from "@/lib/services/exams";
import { createFullQuestion, updateExamPoints, questionTypeLabel, type QuestionKind } from "@/lib/services/questions-extended";
import { createClient } from "@/lib/supabase/client";
import { generateToken } from "@/lib/services/share-links";
import { IconArrowRight, IconArrowLeft, IconPlus, IconTrash, IconCheck } from "@/components/ui/Icons";

type Step = 1 | 2 | 3 | 4 | 5 | 6;

interface QDraft {
  tempId: string; type: QuestionKind; text: string; points: number;
  options?: { id: string; text: string }[]; correctOptionId?: string;
  correctBool?: boolean; correctAnswer?: string; correctNumber?: number;
  tolerance?: number; optionIds?: string[]; timeLimit?: number;
}

const STEPS = [
  { n: 1, label: "المعلومات" }, { n: 2, label: "الإعدادات" }, { n: 3, label: "الطلاب" },
  { n: 4, label: "الأسئلة" }, { n: 5, label: "المعاينة" }, { n: 6, label: "النشر" },
];

export default function NewExamWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [examId, setExamId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const [basic, setBasic] = useState({ title: "", description: "", subject: "", grade_level: "", instructions: "" });
  const [settings, setSettings] = useState({
    duration_minutes: 30, max_attempts: 1, passing_marks: 0,
    starts_at: "", ends_at: "", access_mode: "all",
    shuffle_questions: false, shuffle_options: false, show_result: true,
    show_correct_answers: false, allow_back_navigation: true, auto_submit: true,
  });
  const [questions, setQuestions] = useState<QDraft[]>([]);
  const [showAddQ, setShowAddQ] = useState(false);
  const [guidance, setGuidance] = useState({ show: false, verse: "", hadith: "", tips: "", custom_message: "" });

  async function saveStep1() {
    if (basic.title.trim().length < 3) return setErr("العنوان 3 أحرف على الأقل");
    setSaving(true); setErr("");
    const { data, error } = await createExam({
      title: basic.title, description: basic.description || undefined,
      instructions: basic.instructions || undefined,
      durationMinutes: settings.duration_minutes,
      maxAttempts: settings.max_attempts,
      accessMode: settings.access_mode,
    });
    if (error || !data) { setSaving(false); return setErr(error || "فشل"); }
    const supabase = createClient();
    await supabase.from("exams").update({
      subject: basic.subject || null, grade_level: basic.grade_level || null,
    }).eq("id", data.id);
    setExamId(data.id); setSaving(false); setStep(2);
  }

  async function saveStep2() {
    if (!examId) return;
    if (settings.starts_at && settings.ends_at && new Date(settings.starts_at) >= new Date(settings.ends_at))
      return setErr("تاريخ النهاية يجب أن يكون بعد البداية");
    setSaving(true); setErr("");
    const supabase = createClient();
    const { error } = await supabase.from("exams").update({
      show_guidance: guidance.show,
      guidance_verse: guidance.verse || null,
      guidance_hadith: guidance.hadith || null,
      guidance_tips: guidance.tips || null,
      custom_message: guidance.custom_message || null,
      duration_minutes: settings.duration_minutes, max_attempts: settings.max_attempts,
      passing_marks: settings.passing_marks, access_mode: settings.access_mode,
      starts_at: settings.starts_at ? new Date(settings.starts_at).toISOString() : null,
      ends_at: settings.ends_at ? new Date(settings.ends_at).toISOString() : null,
      shuffle_questions: settings.shuffle_questions, shuffle_options: settings.shuffle_options,
    }).eq("id", examId);
    await supabase.from("exam_settings").update({
      show_result: settings.show_result, show_correct_answers: settings.show_correct_answers,
      allow_back_navigation: settings.allow_back_navigation, auto_submit: settings.auto_submit,
    }).eq("exam_id", examId);
    setSaving(false);
    if (error) return setErr(error.message);
    setStep(3);
  }

  async function addQuestion(q: QDraft) {
    if (!examId) return;
    setSaving(true);
    const content: any = { text: q.text };
    let correct: any = null;
    if (q.type === "mcq" && q.options) { content.options = q.options; correct = { optionId: q.correctOptionId }; }
    else if (q.type === "multi_answer" && q.options) { content.options = q.options; correct = { optionIds: q.optionIds || [] }; }
    else if (q.type === "truefalse") { correct = { bool: q.correctBool }; }
    else if (q.type === "short_answer") { correct = { accepted: [q.correctAnswer || ""] }; }
    else if (q.type === "numeric") { correct = { value: q.correctNumber ?? 0, tolerance: q.tolerance ?? 0 }; }
    else if (q.type === "essay") { correct = { manual: true }; }

    const { error } = await createFullQuestion({
      exam_id: examId, question_type: q.type, content, correct_answer: correct,
      points: q.points, position: questions.length + 1,
      time_limit_seconds: q.timeLimit || null,
    });
    setSaving(false);
    if (error) return alert(error);
    await updateExamPoints(examId);
    setQuestions([...questions, q]);
    setShowAddQ(false);
  }

  async function deleteQ(index: number) {
    if (!examId) return;
    if (!confirm("حذف السؤال؟")) return;
    const supabase = createClient();
    const { data } = await supabase.from("questions").select("id").eq("exam_id", examId).order("position");
    const q = data?.[index];
    if (q) await supabase.from("questions").delete().eq("id", q.id);
    await updateExamPoints(examId);
    setQuestions(questions.filter((_, i) => i !== index));
  }

  async function publish() {
    if (!examId) return;
    if (questions.length === 0) return setErr("أضف سؤالاً واحداً على الأقل");
    setSaving(true); setErr("");
    const supabase = createClient();
    const { data: currentExam, error: lookupError } = await supabase
      .from("exams").select("share_token").eq("id", examId).single();
    if (lookupError || !currentExam) {
      setSaving(false);
      return setErr(lookupError?.message || "تعذر العثور على الاختبار");
    }
    const { error } = await supabase.from("exams").update({
      status: "published",
      share_token: currentExam.share_token || generateToken(),
      published_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("id", examId);
    setSaving(false);
    if (error) return setErr(error.message);
    router.push(`/teacher/exams/${examId}`);
  }

  const totalPoints = questions.reduce((s, q) => s + q.points, 0);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">إنشاء اختبار جديد</h1>
          <p className="text-sm text-brand-silver">خطوة {step} من 6</p>
        </div>
        <Button variant="ghost" onClick={() => router.push("/teacher/exams")}>إلغاء</Button>
      </div>

      <Card>
        <div className="flex items-center justify-between gap-1 overflow-x-auto">
          {STEPS.map((s, i) => {
            const active = step === s.n;
            const done = step > s.n;
            return (
              <div key={s.n} className="flex items-center gap-2 flex-1 min-w-[90px]">
                <div className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold shrink-0 ${active ? "bg-brand-purple text-white" : done ? "bg-emerald-500 text-white" : "bg-surface-raised text-brand-silver"}`}>
                  {done ? <IconCheck className="h-4 w-4" /> : s.n}
                </div>
                <span className={`text-xs hidden sm:block ${active ? "text-brand-purple font-semibold" : "text-brand-silver"}`}>{s.label}</span>
                {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border" />}
              </div>
            );
          })}
        </div>
      </Card>

      {err && <div className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{err}</div>}

      {step === 1 && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">المعلومات الأساسية</h2>
          <Input label="عنوان الاختبار *" value={basic.title} onChange={e => setBasic({ ...basic, title: e.target.value })} />
          <div>
            <label className="text-sm font-medium mb-1 block">الوصف</label>
            <textarea className="w-full rounded-xl border border-border bg-surface-raised p-3 text-sm min-h-20" value={basic.description} onChange={e => setBasic({ ...basic, description: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="المادة" value={basic.subject} onChange={e => setBasic({ ...basic, subject: e.target.value })} />
            <Input label="الصف" value={basic.grade_level} onChange={e => setBasic({ ...basic, grade_level: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">تعليمات الطالب</label>
            <textarea className="w-full rounded-xl border border-border bg-surface-raised p-3 text-sm min-h-24" value={basic.instructions} onChange={e => setBasic({ ...basic, instructions: e.target.value })} />
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={saveStep1} loading={saving}>التالي <IconArrowLeft /></Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card className="space-y-5">
          <h2 className="text-lg font-semibold">إعدادات الاختبار</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="المدة (دقائق) *" type="number" min={1} value={settings.duration_minutes} onChange={e => setSettings({ ...settings, duration_minutes: Number(e.target.value) })} />
            <Input label="المحاولات" type="number" min={1} value={settings.max_attempts} onChange={e => setSettings({ ...settings, max_attempts: Number(e.target.value) })} />
            <Input label="درجة النجاح" type="number" min={0} value={settings.passing_marks} onChange={e => setSettings({ ...settings, passing_marks: Number(e.target.value) })} />
            <div>
              <label className="text-sm font-medium mb-1 block">الوصول</label>
              <select className="h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm" value={settings.access_mode} onChange={e => setSettings({ ...settings, access_mode: e.target.value })}>
                <option value="all">رابط مفتوح</option>
                <option value="code">رمز دخول</option>
              </select>
            </div>
            <Input label="بداية" type="datetime-local" value={settings.starts_at} onChange={e => setSettings({ ...settings, starts_at: e.target.value })} />
            <Input label="نهاية" type="datetime-local" value={settings.ends_at} onChange={e => setSettings({ ...settings, ends_at: e.target.value })} />
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-sm font-semibold mb-3">سلوك الاختبار</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { k: "shuffle_questions", l: "ترتيب عشوائي للأسئلة" },
                { k: "shuffle_options", l: "ترتيب عشوائي للخيارات" },
                { k: "show_result", l: "إظهار النتيجة بعد التسليم" },
                { k: "show_correct_answers", l: "إظهار الإجابات الصحيحة" },
                { k: "allow_back_navigation", l: "السماح بالرجوع للسؤال السابق" },
                { k: "auto_submit", l: "تسليم تلقائي عند انتهاء الوقت" },
              ].map(({ k, l }) => (
                <label key={k} className="flex items-center gap-2 rounded-lg bg-surface-raised p-3 text-sm cursor-pointer">
                  <input type="checkbox" className="accent-brand-purple" checked={(settings as any)[k]} onChange={e => setSettings({ ...settings, [k]: e.target.checked })} />
                  {l}
                </label>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-sm font-semibold mb-3">رسائل التوجيه قبل الاختبار</p>
            <label className="flex items-center gap-2 rounded-lg bg-surface-raised p-3 text-sm cursor-pointer mb-3">
              <input type="checkbox" className="accent-brand-purple" checked={guidance.show} onChange={e => setGuidance({...guidance, show: e.target.checked})} />
              إظهار رسائل التوجيه في صفحة التعليمات
            </label>
            {guidance.show && (
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">آية قرآنية (اختياري)</label>
                  <select className="h-10 w-full rounded-lg border border-border bg-surface-raised px-3 text-sm" value={guidance.verse} onChange={e => setGuidance({...guidance, verse: e.target.value})}>
                    <option value="">— بدون —</option>
                    <option value="يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَكُونُوا مَعَ الصَّادِقِينَ">اتقوا الله وكونوا مع الصادقين - التوبة 119</option>
                    <option value="وَلَا تَلْبِسُوا الْحَقَّ بِالْبَاطِلِ وَتَكْتُمُوا الْحَقَّ وَأَنتُمْ تَعْلَمُونَ">ولا تلبسوا الحق بالباطل - البقرة 42</option>
                    <option value="وَاتَّقُوا اللَّهَ وَيُعَلِّمُكُمُ اللَّهُ ۗ وَاللَّهُ بِكُلِّ شَيْءٍ عَلِيمٌ">واتقوا الله ويعلمكم الله - البقرة 282</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">حديث نبوي (اختياري)</label>
                  <select className="h-10 w-full rounded-lg border border-border bg-surface-raised px-3 text-sm" value={guidance.hadith} onChange={e => setGuidance({...guidance, hadith: e.target.value})}>
                    <option value="">— بدون —</option>
                    <option value="مَن غَشَّنا فليسَ مِنَّا">من غشنا فليس منا - رواه مسلم</option>
                    <option value="إنَّ اللهَ يُحِبُّ إذا عَمِلَ أحدُكم عملًا أن يُتْقِنَه">إن الله يحب إذا عمل أحدكم عملاً أن يتقنه</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">نصائح (اختياري)</label>
                  <textarea className="w-full rounded-lg border border-border bg-surface-raised p-2 text-sm" rows={2} value={guidance.tips} onChange={e => setGuidance({...guidance, tips: e.target.value})} placeholder="نصائح قصيرة للطلاب..." />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">رسالة مخصصة (اختياري)</label>
                  <textarea className="w-full rounded-lg border border-border bg-surface-raised p-2 text-sm" rows={2} value={guidance.custom_message} onChange={e => setGuidance({...guidance, custom_message: e.target.value})} placeholder="رسالة أمانة علمية مخصصة..." />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={() => setStep(1)}><IconArrowRight /> السابق</Button>
            <Button onClick={saveStep2} loading={saving}>التالي <IconArrowLeft /></Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">الطلاب المستهدفون</h2>
          <label className="flex items-center gap-3 rounded-xl border border-brand-purple bg-brand-purple/5 p-4 cursor-pointer">
            <input type="radio" defaultChecked className="accent-brand-purple" />
            <div><p className="font-medium">رابط مفتوح للجميع</p><p className="text-xs text-brand-silver">أي طالب يملك الرابط يمكنه الدخول</p></div>
          </label>
          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={() => setStep(2)}><IconArrowRight /> السابق</Button>
            <Button onClick={() => setStep(4)}>التالي <IconArrowLeft /></Button>
          </div>
        </Card>
      )}

      {step === 4 && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">الأسئلة ({questions.length})</h2>
              <p className="text-sm text-brand-silver">مجموع الدرجات: {totalPoints}</p>
            </div>
            <Button onClick={() => setShowAddQ(true)} className="gap-2"><IconPlus className="h-4 w-4" /> إضافة سؤال</Button>
          </div>

          {questions.length === 0 ? (
            <div className="text-center py-12 text-brand-silver">
              <p className="font-medium">لم تضف أسئلة بعد</p>
            </div>
          ) : (
            <div className="space-y-2">
              {questions.map((q, i) => (
                <div key={q.tempId} className="rounded-xl border border-border p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-surface-raised text-xs font-bold">{i + 1}</span>
                        <span className="text-xs text-brand-silver">{questionTypeLabel(q.type)} • {q.points} درجة</span>
                        {q.timeLimit && <span className="text-xs bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded">⏱ {q.timeLimit}ث</span>}
                      </div>
                      <p className="text-sm mt-1">{q.text}</p>
                    </div>
                    <Button size="sm" variant="danger" onClick={() => deleteQ(i)}><IconTrash /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={() => setStep(3)}><IconArrowRight /> السابق</Button>
            <Button onClick={() => setStep(5)} disabled={questions.length === 0}>التالي <IconArrowLeft /></Button>
          </div>
        </Card>
      )}

      {step === 5 && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">معاينة</h2>
          <div className="rounded-xl bg-surface-raised p-4 space-y-2 text-sm">
            <p><b>العنوان:</b> {basic.title}</p>
            <p><b>المدة:</b> {settings.duration_minutes} دقيقة • <b>المحاولات:</b> {settings.max_attempts}</p>
            <p><b>الأسئلة:</b> {questions.length} • <b>المجموع:</b> {totalPoints}</p>
          </div>
          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={() => setStep(4)}><IconArrowRight /> السابق</Button>
            <Button onClick={() => setStep(6)}>التالي <IconArrowLeft /></Button>
          </div>
        </Card>
      )}

      {step === 6 && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">النشر</h2>
          <div className="rounded-xl border border-success/30 bg-success/5 p-4 text-sm space-y-1">
            <p>✓ {questions.length} سؤال</p>
            <p>✓ {totalPoints} درجة</p>
            <p>✓ المدة {settings.duration_minutes} دقيقة</p>
          </div>
          <div className="flex justify-between pt-2">
            <Button variant="secondary" onClick={() => setStep(5)}><IconArrowRight /> السابق</Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => router.push(`/teacher/exams/${examId}`)}>حفظ كمسودة</Button>
              <Button onClick={publish} loading={saving}>نشر الآن</Button>
            </div>
          </div>
        </Card>
      )}

      <AddQuestionModal open={showAddQ} onClose={() => setShowAddQ(false)} onAdd={addQuestion} saving={saving} />
    </div>
  );
}

function AddQuestionModal({ open, onClose, onAdd, saving }: { open: boolean; onClose: () => void; onAdd: (q: QDraft) => void; saving: boolean }) {
  const [type, setType] = useState<QuestionKind>("mcq");
  const [text, setText] = useState("");
  const [points, setPoints] = useState(1);
  const [timeLimit, setTimeLimit] = useState(0);
  const [options, setOptions] = useState([{ id: "o1", text: "" }, { id: "o2", text: "" }]);
  const [correctOptionId, setCorrectOptionId] = useState("o1");
  const [optionIds, setOptionIds] = useState<string[]>([]);
  const [correctBool, setCorrectBool] = useState(true);
  const [correctAnswer, setCorrectAnswer] = useState("");
  const [correctNumber, setCorrectNumber] = useState(0);
  const [tolerance, setTolerance] = useState(0);

  function reset() {
    setText(""); setPoints(1); setTimeLimit(0); setOptions([{ id: "o1", text: "" }, { id: "o2", text: "" }]);
    setCorrectOptionId("o1"); setOptionIds([]); setCorrectBool(true); setCorrectAnswer(""); setCorrectNumber(0); setTolerance(0);
  }

  function submit() {
    if (!text.trim()) return alert("نص السؤال مطلوب");
    onAdd({
      tempId: Date.now().toString(), type, text, points,
      options: (type === "mcq" || type === "multi_answer") ? options : undefined,
      correctOptionId, optionIds, correctBool, correctAnswer, correctNumber, tolerance,
      timeLimit: timeLimit > 0 ? timeLimit : undefined,
    });
    reset();
  }

  return (
    <Modal open={open} onClose={onClose} title="إضافة سؤال" size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>إلغاء</Button><Button onClick={submit} loading={saving}>حفظ</Button></>}>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium mb-1 block">نوع السؤال</label>
          <select className="h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm" value={type} onChange={e => setType(e.target.value as QuestionKind)}>
            <option value="mcq">اختيار متعدد</option>
            <option value="truefalse">صح/خطأ</option>
            <option value="multi_answer">متعدد الإجابات</option>
            <option value="short_answer">إجابة قصيرة</option>
            <option value="essay">مقالي</option>
            <option value="numeric">رقمي</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium mb-1 block">نص السؤال *</label>
          <textarea className="w-full rounded-xl border border-border bg-surface-raised p-3 text-sm min-h-20" value={text} onChange={e => setText(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="الدرجة" type="number" min={0.5} step={0.5} value={points} onChange={e => setPoints(Number(e.target.value))} />
          <div>
            <label className="text-sm font-medium mb-1 block">وقت السؤال (ثوان، اختياري)</label>
            <input type="number" min={0} className="h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm"
              value={timeLimit} onChange={e => setTimeLimit(Number(e.target.value))} placeholder="0 = بدون حد" />
          </div>
        </div>

        {(type === "mcq" || type === "multi_answer") && (
          <div>
            <label className="text-sm font-medium mb-2 block">الخيارات</label>
            {options.map((o, i) => (
              <div key={o.id} className="flex items-center gap-2 mb-2">
                <input type={type === "mcq" ? "radio" : "checkbox"}
                  checked={type === "mcq" ? correctOptionId === o.id : optionIds.includes(o.id)}
                  onChange={() => {
                    if (type === "mcq") setCorrectOptionId(o.id);
                    else setOptionIds(optionIds.includes(o.id) ? optionIds.filter(x => x !== o.id) : [...optionIds, o.id]);
                  }}
                  className="accent-brand-purple shrink-0" />
                <input className="flex-1 rounded-lg border border-border bg-surface-raised px-2 py-1.5 text-sm" value={o.text}
                  onChange={e => setOptions(options.map((x, xi) => xi === i ? { ...x, text: e.target.value } : x))} placeholder={`الخيار ${i + 1}`} />
                {options.length > 2 && <button onClick={() => setOptions(options.filter((_, xi) => xi !== i))} className="text-danger text-xs">حذف</button>}
              </div>
            ))}
            <Button size="sm" variant="ghost" onClick={() => setOptions([...options, { id: `o${Date.now()}`, text: "" }])}>+ خيار</Button>
          </div>
        )}

        {type === "truefalse" && (
          <div className="flex gap-3">
            <label className="flex items-center gap-2 text-sm"><input type="radio" checked={correctBool} onChange={() => setCorrectBool(true)} className="accent-brand-purple" /> صح</label>
            <label className="flex items-center gap-2 text-sm"><input type="radio" checked={!correctBool} onChange={() => setCorrectBool(false)} className="accent-brand-purple" /> خطأ</label>
          </div>
        )}

        {type === "short_answer" && <Input label="الإجابة النموذجية" value={correctAnswer} onChange={e => setCorrectAnswer(e.target.value)} />}
        {type === "numeric" && (
          <div className="grid grid-cols-2 gap-3">
            <Input label="القيمة الصحيحة" type="number" value={correctNumber} onChange={e => setCorrectNumber(Number(e.target.value))} />
            <Input label="هامش الخطأ" type="number" value={tolerance} onChange={e => setTolerance(Number(e.target.value))} />
          </div>
        )}
        {type === "essay" && <p className="text-sm text-brand-silver">سيُصحح يدوياً من لوحة التصحيح</p>}
      </div>
    </Modal>
  );
}
