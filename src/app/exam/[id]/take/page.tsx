"use client";
import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { IconClock, IconCheck, IconAlert, IconArrowLeft, IconArrowRight, IconHelp } from "@/components/ui/Icons";
import { ReviewScreen } from "@/components/exam/ReviewScreen";
import { useExamTracker } from "@/hooks/useExamTracker";

function TakeExamPageInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [attemptId, setAttemptId] = useState("");
  const [questions, setQuestions] = useState<any[]>([]);
  const [exam, setExam] = useState<any>(null);
  const [settings, setSettings] = useState<any>({ allow_back_navigation: true });
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [current, setCurrent] = useState(0);
  const [totalTimeLeft, setTotalTimeLeft] = useState(0);
  const [questionTimeLeft, setQuestionTimeLeft] = useState(0);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [online, setOnline] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpSent, setHelpSent] = useState(false);
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [showReview, setShowReview] = useState(false);
  const [timeWarning, setTimeWarning] = useState<number | null>(null);
  const warnedRef = useRef<Set<number>>(new Set());
  const qStartTimes = useRef<Record<string, number>>({});
  
  // تفعيل تتبع الأحداث الأمنية
  useExamTracker(attemptId, !!attemptId);

  // تهيئة
  useEffect(() => {
    const aid = sessionStorage.getItem(`attempt_${id}`) ?? localStorage.getItem(`attempt_${id}`);
    const qs = sessionStorage.getItem(`questions_${id}`);
    const ex = sessionStorage.getItem(`exam_${id}`);
    const st = sessionStorage.getItem(`settings_${id}`);
    const exp = sessionStorage.getItem(`expires_${id}`);
    if (!aid || !qs) { router.push(`/exam/${id}`); return; }
    setAttemptId(aid);
    const qsArr = JSON.parse(qs);
    setQuestions(qsArr);
    if (ex) setExam(JSON.parse(ex));
    if (st) setSettings(JSON.parse(st));

    const saved = localStorage.getItem(`answers_${id}`);
    if (saved) {
      try { setAnswers(JSON.parse(saved)); } catch {}
    }

    // استرجاع أوقات بدء كل سؤال
    const savedQStarts = localStorage.getItem(`qStarts_${id}`);
    if (savedQStarts) qStartTimes.current = JSON.parse(savedQStarts);

    if (exp) {
      const update = () => setTotalTimeLeft(Math.max(0, Math.floor((new Date(exp).getTime() - Date.now()) / 1000)));
      update();
      const t = setInterval(update, 1000);
      return () => clearInterval(t);
    }
  }, [id, router]);

  // حالة الاتصال
  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  // مؤقت السؤال الحالي
  useEffect(() => {
    if (!questions.length) return;
    const q = questions[current];
    if (!q.time_limit_seconds) { setQuestionTimeLeft(0); return; }

    // سجل وقت بدء السؤال إذا لم يكن مسجلاً
    if (!qStartTimes.current[q.id]) {
      qStartTimes.current[q.id] = Date.now();
      localStorage.setItem(`qStarts_${id}`, JSON.stringify(qStartTimes.current));
    }

    const update = () => {
      const start = qStartTimes.current[q.id] || Date.now();
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const remaining = Math.max(0, q.time_limit_seconds - elapsed);
      setQuestionTimeLeft(remaining);
      if (remaining === 0 && current < questions.length - 1) {
        // انتقل للسؤال التالي تلقائياً
        setTimeout(() => setCurrent(c => Math.min(c + 1, questions.length - 1)), 1500);
      }
    };
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [current, questions, id]);

  // إرسال تلقائي عند انتهاء الوقت
  useEffect(() => {
    if (totalTimeLeft === 1) doSubmit();
  }, [totalTimeLeft]);

  // تنبيهات الوقت
  useEffect(() => {
    if (!totalTimeLeft || warnedRef.current.has(totalTimeLeft)) return;
    const warnings = [600, 300, 60];
    if (warnings.includes(totalTimeLeft)) {
      warnedRef.current.add(totalTimeLeft);
      setTimeWarning(totalTimeLeft);
      setTimeout(() => setTimeWarning(null), 10000);
    }
  }, [totalTimeLeft]);

  async function saveAnswer(qid: string, val: any) {
    setAnswers(prev => {
      const next = { ...prev, [qid]: val };
      localStorage.setItem(`answers_${id}`, JSON.stringify(next));
      return next;
    });
    setSaveState("saving");
    try {
      const res = await fetch(`/api/public/attempt/${attemptId}/save`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_id: qid, answer: val }),
      });
      setSaveState(res.ok ? "saved" : "error");
    } catch { setSaveState("error"); }
  }

  async function doSubmit() {
    if (!attemptId || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/attempt/${attemptId}/submit`, { method: "POST" });
      const data = await res.json();
      if (res.ok || data.score != null) {
        sessionStorage.removeItem(`attempt_${id}`);
        localStorage.removeItem(`attempt_${id}`);
        sessionStorage.removeItem(`questions_${id}`);
        sessionStorage.removeItem(`exam_${id}`);
        sessionStorage.removeItem(`expires_${id}`);
        sessionStorage.removeItem(`settings_${id}`);
        localStorage.removeItem(`answers_${id}`);
        localStorage.removeItem(`qStarts_${id}`);
        localStorage.setItem(`last_attempt_${id}`, attemptId);
        router.push(`/exam/${id}/result?score=${data.score || 0}`);
      } else {
        alert(data.error || "فشل التسليم");
        setSubmitting(false);
      }
    } catch {
      alert("خطأ في الاتصال");
      setSubmitting(false);
    }
  }

  async function sendHelp(reason: string) {
    try {
      await fetch(`/api/public/attempt/${attemptId}/help`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      setHelpSent(true);
      setTimeout(() => { setHelpOpen(false); setHelpSent(false); }, 2000);
    } catch {}
  }

  if (!questions.length) return <div className="grid min-h-screen place-items-center text-brand-silver">جارٍ التحميل...</div>;

  if (showReview) {
    return <ReviewScreen questions={questions} answers={answers} markedForReview={markedForReview} onNavigate={(i) => { setCurrent(i); setShowReview(false); }} onConfirmSubmit={() => { setShowReview(false); setConfirmOpen(true); }} submitting={submitting} />;
  }

  const q = questions[current];
  const answered = questions.filter(qq => answers[qq.id] !== undefined).length;
  const unanswered = questions.length - answered;
  const markedCount = markedForReview.size;
  const totalMm = String(Math.floor(totalTimeLeft / 60)).padStart(2, "0");
  const totalSs = String(totalTimeLeft % 60).padStart(2, "0");
  const qMm = String(Math.floor(questionTimeLeft / 60)).padStart(2, "0");
  const qSs = String(questionTimeLeft % 60).padStart(2, "0");
  const low = totalTimeLeft < 300;
  const critical = totalTimeLeft < 60;
  const canGoBack = settings.allow_back_navigation !== false;

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">{exam?.title}</p>
            <p className="text-xs text-brand-silver">سؤال {current + 1} من {questions.length}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {!online && <span className="rounded-md bg-rose-500/15 px-2 py-1 text-[10px] font-bold text-rose-500 animate-pulse">غير متصل</span>}
            {saveState === "saved" && <span className="hidden sm:flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-500"><IconCheck className="h-3 w-3" /> محفوظ</span>}
            {saveState === "saving" && <span className="hidden sm:flex items-center gap-1 rounded-md bg-surface-raised px-2 py-1 text-[10px] text-brand-silver animate-pulse">حفظ...</span>}
            {saveState === "error" && <span className="rounded-md bg-rose-500/15 px-2 py-1 text-[10px] text-rose-500">خطأ حفظ</span>}
            <button onClick={() => setHelpOpen(true)} className="rounded-md bg-surface-raised p-1.5 hover:bg-border" title="أحتاج مساعدة">
              <IconHelp className="h-4 w-4 text-brand-silver" />
            </button>
            <div className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums ${critical ? "bg-rose-500 text-white animate-pulse" : low ? "bg-amber-500/20 text-amber-500" : "bg-brand-purple/15 text-brand-purple"}`}>
              <IconClock className="h-3.5 w-3.5" /> {totalMm}:{totalSs}
            </div>
          </div>
        </div>
        <div className="h-1 bg-surface-raised">
          <div className={`h-full transition-all duration-300 ${critical ? "bg-rose-500" : low ? "bg-amber-500" : "bg-brand-purple"}`} style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
        </div>
      </header>

      <main className="mx-auto max-w-3xl p-3 sm:p-4 pb-24">
        {questionTimeLeft > 0 && (
          <div className={`mb-3 flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${questionTimeLeft < 10 ? "border-rose-500/30 bg-rose-500/10 text-rose-500" : "border-amber-500/30 bg-amber-500/10 text-amber-500"}`}>
            <span className="flex items-center gap-2"><IconClock className="h-4 w-4" /> وقت هذا السؤال</span>
            <span className="font-mono font-bold">{qMm}:{qSs}</span>
          </div>
        )}

        <Card>
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="rounded-full bg-brand-purple/15 text-brand-purple px-3 py-1 font-medium">سؤال {current + 1}</span>
            <span className="text-brand-silver">{q.points} درجة</span>
          </div>
          <p className="text-base sm:text-lg font-medium mb-5 leading-relaxed">{q.content.text}</p>

          <div className="space-y-2">
            {q.question_type === "mcq" && q.content.options?.map((o: any) => (
              <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 text-sm transition-all ${answers[q.id] === o.id ? "border-brand-purple bg-brand-purple/10" : "border-border hover:bg-surface-raised"}`}>
                <input type="radio" checked={answers[q.id] === o.id} onChange={() => saveAnswer(q.id, o.id)} className="accent-brand-purple" />
                <span className="flex-1">{o.text}</span>
              </label>
            ))}
            {q.question_type === "multi_answer" && q.content.options?.map((o: any) => {
              const sel = (answers[q.id] as string[]) || [];
              const isSelected = sel.includes(o.id);
              return (
                <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 text-sm transition-all ${isSelected ? "border-brand-purple bg-brand-purple/10" : "border-border hover:bg-surface-raised"}`}>
                  <input type="checkbox" checked={isSelected} onChange={() => {
                    const next = isSelected ? sel.filter(x => x !== o.id) : [...sel, o.id];
                    saveAnswer(q.id, next);
                  }} className="accent-brand-purple" />
                  <span className="flex-1">{o.text}</span>
                </label>
              );
            })}
            {q.question_type === "truefalse" && (
              <div className="grid grid-cols-2 gap-3">
                {[true, false].map(v => (
                  <button key={String(v)} onClick={() => saveAnswer(q.id, v)}
                    className={`rounded-xl border-2 p-4 text-base font-medium transition-all ${answers[q.id] === v ? "border-brand-purple bg-brand-purple/10 text-brand-purple" : "border-border hover:bg-surface-raised"}`}>
                    {v ? "✓ صح" : "✗ خطأ"}
                  </button>
                ))}
              </div>
            )}
            {q.question_type === "short_answer" && (
              <input className="h-12 w-full rounded-xl border border-border bg-surface-raised px-4 text-base"
                placeholder="اكتب إجابتك..." value={answers[q.id] || ""}
                onChange={e => saveAnswer(q.id, e.target.value)} />
            )}
            {q.question_type === "essay" && (
              <textarea className="min-h-40 w-full rounded-xl border border-border bg-surface-raised p-4 text-base leading-relaxed"
                placeholder="اكتب إجابتك هنا..." value={answers[q.id] || ""}
                onChange={e => saveAnswer(q.id, e.target.value)} />
            )}
            {q.question_type === "numeric" && (
              <input type="number" step="any" className="h-12 w-full rounded-xl border border-border bg-surface-raised px-4 text-base"
                placeholder="أدخل قيمة رقمية..." value={answers[q.id] || ""}
                onChange={e => saveAnswer(q.id, e.target.value)} />
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <button onClick={() => {
              const next = new Set(markedForReview);
              if (next.has(q.id)) next.delete(q.id); else next.add(q.id);
              setMarkedForReview(next);
            }} className={`text-xs px-3 py-1.5 rounded-lg border ${markedForReview.has(q.id) ? "border-amber-500 bg-amber-500/10 text-amber-500" : "border-border text-brand-silver"}`}>
              {markedForReview.has(q.id) ? "✓ للمراجعة" : "وضع علامة للمراجعة"}
            </button>
          </div>
        </Card>

        {/* Navigation Grid */}
        <div className="mt-3 rounded-2xl border border-border bg-surface p-3">
          <p className="text-xs text-brand-silver text-center mb-2">التنقل بين الأسئلة</p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {questions.map((qq, i) => {
              const isAns = answers[qq.id] !== undefined;
              const isCur = i === current;
              const isMarked = markedForReview.has(qq.id);
              return (
                <button key={qq.id} onClick={() => setCurrent(i)}
                  className={`relative h-9 w-9 rounded-lg text-xs font-bold transition-all ${isCur ? "bg-brand-purple text-white scale-110" : isAns ? "bg-emerald-500/20 text-emerald-500" : "bg-surface-raised text-brand-silver hover:bg-border"}`}>
                  {i + 1}
                  {isMarked && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500" />}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex justify-center gap-3 text-[10px] text-brand-silver">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-emerald-500" />مجاب</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-amber-500" />للمراجعة</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-surface-raised" />فارغ</span>
          </div>
        </div>

        {/* Bottom Actions - Sticky */}
        <div className="fixed bottom-0 left-0 right-0 border-t border-border bg-surface/95 backdrop-blur p-3 z-20">
          <div className="mx-auto max-w-3xl flex items-center justify-between gap-2">
            {canGoBack ? (
              <Button variant="secondary" disabled={current === 0} onClick={() => setCurrent(c => c - 1)} className="gap-1">
                <IconArrowRight /> السابق
              </Button>
            ) : (
              <div className="w-24" />
            )}
            <span className="text-xs text-brand-silver">
              {answered}/{questions.length} مجاب{markedCount > 0 && ` • ${markedCount} للمراجعة`}
            </span>
            <div className="flex gap-2">
              {current < questions.length - 1 ? (
                <Button onClick={() => setCurrent(c => c + 1)} className="gap-1">التالي <IconArrowLeft /></Button>
              ) : (
                <Button onClick={() => setShowReview(true)} variant="success">مراجعة وتسليم</Button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Time Warning Toast */}
      {timeWarning && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 animate-pulse">
          <div className={`rounded-xl px-6 py-3 font-bold shadow-2xl ${timeWarning === 60 ? "bg-rose-500 text-white" : "bg-amber-500 text-white"}`}>
            ⏱ تبقى {timeWarning === 600 ? "10" : timeWarning === 300 ? "5" : "1"} {timeWarning === 60 ? "دقيقة" : "دقائق"} على انتهاء الاختبار
          </div>
        </div>
      )}

      {/* Submit Modal */}
      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="تأكيد التسليم"
        footer={<><Button variant="secondary" onClick={() => setConfirmOpen(false)}>مراجعة</Button><Button onClick={doSubmit} loading={submitting}>تأكيد التسليم</Button></>}>
        <div className="space-y-3 text-sm">
          <div className="flex items-center gap-3 rounded-lg bg-amber-500/10 p-3 text-amber-500">
            <IconAlert className="h-5 w-5 shrink-0" />
            <span>بعد التسليم لا يمكنك تعديل إجاباتك.</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-emerald-500/10 p-3 text-center">
              <p className="text-2xl font-bold text-emerald-500 tabular-nums">{answered}</p>
              <p className="text-xs">مُجابة</p>
            </div>
            <div className="rounded-lg bg-rose-500/10 p-3 text-center">
              <p className="text-2xl font-bold text-rose-500 tabular-nums">{unanswered}</p>
              <p className="text-xs">غير مُجابة</p>
            </div>
          </div>
          {markedCount > 0 && (
            <p className="text-xs text-amber-500 text-center">لديك {markedCount} سؤال معلّم للمراجعة</p>
          )}
        </div>
      </Modal>

      {/* Help Modal */}
      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="أحتاج مساعدة">
        {helpSent ? (
          <div className="text-center py-6">
            <IconCheck className="h-10 w-10 mx-auto text-emerald-500 mb-3" />
            <p className="font-medium">تم إرسال طلب المساعدة للمدرّس</p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-brand-silver mb-3">اختر نوع المشكلة:</p>
            {["مشكلة في الاتصال", "لا يظهر السؤال", "لا أستطيع حفظ الإجابة", "مشكلة في الدخول", "أخرى"].map(reason => (
              <button key={reason} onClick={() => sendHelp(reason)}
                className="w-full text-right p-3 rounded-lg border border-border hover:bg-surface-raised transition text-sm">
                {reason}
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function TakeExamPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <TakeExamPageInner />
    </Suspense>
  );
}
