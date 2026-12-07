"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { getAttemptById, getAttemptAnswers, attemptStatusLabel, attemptStatusTone } from "@/lib/services/attempts";
import { getExamQuestions, gradeQuestion, questionTypeLabel } from "@/lib/services/questions-extended";
import { getAttemptEvents, type ExamEvent } from "@/lib/services/exam-events";
import { createClient } from "@/lib/supabase/client";
import { IconArrowRight, IconClock, IconTrash, IconRefresh, IconAlert, IconCheck, IconMessage, IconActivity } from "@/components/ui/Icons";

const EVENT_LABELS: Record<string, string> = {
  started: "بدأ المحاولة",
  saved_answer: "حفظ إجابة",
  navigated: "انتقل بين الأسئلة",
  focus_lost: "غادر الصفحة",
  focus_gained: "عاد للصفحة",
  visibility_hidden: "أخفى النافذة",
  visibility_visible: "أظهر النافذة",
  copy_attempt: "حاول النسخ",
  paste_attempt: "حاول اللصق",
  context_menu: "فتح قائمة السياق",
  offline: "انقطع الاتصال",
  online: "عاد الاتصال",
  before_unload: "حاول إغلاق الصفحة",
  submitted: "سلّم الاختبار",
  auto_submitted: "تسليم تلقائي",
  help_requested: "طلب مساعدة",
  teacher_extended: "تمديد من المعلم",
  teacher_ended: "إنهاء من المعلم",
  teacher_retry: "إعادة من المعلم",
};

const SEVERITY_TONES = { info: "info", warning: "warning", critical: "danger" } as const;

function AttemptDetailPageInner() {
  const params = useParams<{ id: string; attemptId: string }>();
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<any[]>([]);
  const [events, setEvents] = useState<ExamEvent[]>([]);
  const [tab, setTab] = useState<"answers" | "events">("answers");
  const [showExtend, setShowExtend] = useState(false);
  const [extendMin, setExtendMin] = useState(10);
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  async function load() {
    setLoading(true);
    const [a, q, ans, ev] = await Promise.all([
      getAttemptById(params.attemptId),
      getExamQuestions(params.id),
      getAttemptAnswers(params.attemptId),
      getAttemptEvents(params.attemptId),
    ]);
    setLoading(false);
    if (a.data) setAttempt(a.data);
    setQuestions(q.data ?? []);
    setAnswers(ans.data ?? []);
    setEvents(ev);
  }
  useEffect(() => { load(); }, [params.id, params.attemptId]);

  async function extendTime() {
    if (!attempt || extendMin <= 0) return;
    setBusy(true);
    const res = await fetch(`/api/teacher/attempt/${attempt.id}/extend`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ minutes: extendMin }),
    });
    const result = await res.json().catch(() => null) as {
      error?: string;
      notification?: { sent?: boolean };
    } | null;
    setBusy(false);
    if (!res.ok) return alert(result?.error || "فشل تمديد الوقت");
    setShowExtend(false); load();
    if (result?.notification?.sent !== true) {
      alert("تم تمديد الوقت، لكن تعذر تأكيد إرسال إشعار للمعلم.");
    }
  }

  async function resetAttempt() {
    if (!attempt || !confirm("إعادة تعيين المحاولة؟ ستُحذف كل الإجابات")) return;
    setBusy(true);
    await fetch(`/api/teacher/attempt/${attempt.id}/allow-retry`, { method: "POST" });
    setBusy(false); load();
  }

  async function deleteAttempt() {
    if (!attempt) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from("exam_events").delete().eq("attempt_id", attempt.id);
    await supabase.from("student_answers").delete().eq("attempt_id", attempt.id);
    await supabase.from("exam_attempts").delete().eq("id", attempt.id);
    setBusy(false); setConfirmDel(false);
    window.location.href = `/teacher/exams/${params.id}/attempts`;
  }

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (!attempt) return <Card><p className="text-danger">المحاولة غير موجودة</p></Card>;

  function getAnswer(qid: string) { return answers.find(a => a.question_id === qid)?.answer; }

  const warnings = events.filter(e => e.severity === "warning").length;
  const criticals = events.filter(e => e.severity === "critical").length;
  const focusLosses = events.filter(e => e.event_type === "focus_lost").length;

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex items-center gap-3 flex-wrap justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/teacher/exams/${params.id}/attempts`} className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
          <div>
            <h1 className="text-2xl font-bold">{attempt.student_name}</h1>
            <div className="flex items-center gap-2 mt-1 text-sm flex-wrap">
              <Badge tone={attemptStatusTone(attempt.status)}>{attemptStatusLabel(attempt.status)}</Badge>
              {attempt.score != null && <span className="font-medium">الدرجة: {Number(attempt.score)} / {Number(attempt.total_points || 0)}</span>}
              {attempt.student_id && <Badge tone="success">طالب معروف</Badge>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setShowExtend(true)} className="gap-1"><IconClock className="h-3.5 w-3.5" /> تمديد</Button>
          <Button size="sm" variant="secondary" onClick={resetAttempt} loading={busy} className="gap-1"><IconRefresh className="h-3.5 w-3.5" /> إعادة</Button>
          <Button size="sm" variant="danger" onClick={() => setConfirmDel(true)} className="gap-1"><IconTrash className="h-3.5 w-3.5" /> حذف</Button>
        </div>
      </div>

      {/* Security Alerts */}
      {(warnings > 0 || criticals > 0) && (
        <Card className={`border-${criticals > 0 ? "rose" : "amber"}-500/30 bg-${criticals > 0 ? "rose" : "amber"}-500/5`}>
          <div className="flex items-start gap-3">
            <IconAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">مؤشرات تحتاج مراجعة</p>
              <p className="text-xs text-brand-silver mt-1">
                {criticals > 0 && `${criticals} حدث حرج • `}
                {warnings > 0 && `${warnings} تحذير • `}
                {focusLosses > 0 && `غادر الصفحة ${focusLosses} مرة`}
              </p>
              <p className="text-xs text-brand-silver mt-1">
                ⚠️ هذه مؤشرات للمراجعة فقط — لا تعني الغش تلقائياً.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="بدأ في" value={new Date(attempt.started_at).toLocaleTimeString("ar")} icon={<IconClock />} />
        <StatCard label="سلّم في" value={attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleTimeString("ar") : "—"} icon={<IconCheck />} tone="success" />
        <StatCard label="الأحداث المسجلة" value={events.length} icon={<IconActivity />} tone="brand" />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        <button onClick={() => setTab("answers")} className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === "answers" ? "border-brand-purple text-brand-purple" : "border-transparent text-brand-silver"}`}>
          الإجابات ({answers.length}/{questions.length})
        </button>
        <button onClick={() => setTab("events")} className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === "events" ? "border-brand-purple text-brand-purple" : "border-transparent text-brand-silver"}`}>
          الأحداث ({events.length})
        </button>
      </div>

      {tab === "answers" && (
        <div className="space-y-3">
          {questions.map((q, i) => {
            const ans = getAnswer(q.id);
            const graded = gradeQuestion(q, ans);
            return (
              <Card key={q.id}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-surface-raised text-xs font-bold shrink-0">{i + 1}</span>
                    <div>
                      <p className="font-medium text-sm">{q.content?.text}</p>
                      <div className="flex gap-1 mt-1 flex-wrap">
                        <Badge tone="gray">{questionTypeLabel(q.question_type)}</Badge>
                        <Badge tone="info">{q.points} درجة</Badge>
                        <Badge tone={graded.correct ? "success" : ans ? "danger" : "warning"}>
                          {ans ? (graded.correct ? "✓ صحيحة" : `${graded.awarded} درجة`) : "بدون إجابة"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
                {(q.question_type === "truefalse" || q.question_type === "essay" || q.question_type === "short_answer" || q.question_type === "numeric") && (
                  <div className="rounded-lg bg-surface-raised p-2 text-xs">
                    <p><b>إجابة الطالب:</b> {typeof ans === "object" ? JSON.stringify(ans) : ans === true ? "صح" : ans === false ? "خطأ" : String(ans ?? "—")}</p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === "events" && (
        <Card>
          {events.length === 0 ? (
            <p className="text-center text-sm text-brand-silver py-8">لا توجد أحداث مسجلة</p>
          ) : (
            <div className="space-y-2">
              {events.map(e => (
                <div key={e.id} className="flex items-center gap-3 rounded-lg bg-surface-raised p-2 text-sm">
                  <Badge tone={SEVERITY_TONES[e.severity]}>{e.severity === "critical" ? "حرج" : e.severity === "warning" ? "تحذير" : "معلومة"}</Badge>
                  <span className="flex-1">{EVENT_LABELS[e.event_type] || e.event_type}</span>
                  <span className="text-xs text-brand-silver">{new Date(e.created_at).toLocaleTimeString("ar")}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal open={showExtend} onClose={() => setShowExtend(false)} title="تمديد الوقت"
        footer={<><Button variant="secondary" onClick={() => setShowExtend(false)}>إلغاء</Button><Button onClick={extendTime} loading={busy}>تمديد</Button></>}>
        <Input label="دقائق إضافية" type="number" min={1} max={120} value={extendMin} onChange={e => setExtendMin(Number(e.target.value))} />
      </Modal>

      <Modal open={confirmDel} onClose={() => setConfirmDel(false)} title="حذف المحاولة"
        footer={<><Button variant="secondary" onClick={() => setConfirmDel(false)}>إلغاء</Button><Button variant="danger" onClick={deleteAttempt} loading={busy}>حذف نهائي</Button></>}>
        <p className="text-sm">سيتم حذف المحاولة، إجاباتها، وأحداثها نهائياً.</p>
      </Modal>
    </div>
  );
}

export default function AttemptDetailPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <AttemptDetailPageInner />
    </Suspense>
  );
}
