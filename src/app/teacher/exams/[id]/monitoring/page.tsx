"use client";
import { Suspense } from "react";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { getMonitoringData, type MonitoringData } from "@/lib/services/monitoring";
import type { AttemptRow } from "@/lib/services/attempts";
import { getTemplates, type MessageTemplate } from "@/lib/services/message-templates";
import { getExamEventsAggregated } from "@/lib/services/exam-events";
import { IconArrowRight, IconRefresh, IconUsers, IconCheckCircle, IconAlert, IconClock, IconMessage } from "@/components/ui/Icons";

type EventStats = { total: number; warnings: number; criticals: number; last: string | null };
type AttemptForAction = Pick<AttemptRow, "id" | "student_name">;

function fetchMonitoringSnapshot(examId: string) {
  return Promise.all([getMonitoringData(examId), getExamEventsAggregated(examId)]);
}

function MonitoringPageInner() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<MonitoringData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [eventStats, setEventStats] = useState<Record<string, EventStats>>({});

  const [showExtend, setShowExtend] = useState<AttemptForAction | null>(null);
  const [extendMin, setExtendMin] = useState(10);
  const [busy, setBusy] = useState(false);

  const [showMsg, setShowMsg] = useState(false);
  const [showIndivMsg, setShowIndivMsg] = useState<AttemptForAction | null>(null);
  const [indivBody, setIndivBody] = useState("");
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [msgBody, setMsgBody] = useState("");
  const [msgCategory, setMsgCategory] = useState("general");

  const load = useCallback(async () => {
    const [{ data }, events] = await fetchMonitoringSnapshot(params.id);
    setData(data);
    setEventStats(events);
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    let active = true;
    async function loadInitialData() {
      const [{ data: monitoringData }, events] = await fetchMonitoringSnapshot(params.id);
      if (!active) return;
      setData(monitoringData);
      setEventStats(events);
      setLoading(false);
    }

    void loadInitialData();
    return () => { active = false; };
  }, [params.id]);

  useEffect(() => {
    if (!autoRefresh) return;
    const t = setInterval(() => { void load(); }, 5000);
    return () => clearInterval(t);
  }, [autoRefresh, load]);

  async function handleStopNew() {
    if (!confirm("إيقاف استقبال محاولات جديدة؟ الطلاب الحاليون يستمرون.")) return;
    setBusy(true);
    const supabase = (await import("@/lib/supabase/client")).createClient();
    await supabase.from("exams").update({ stop_new_attempts: true }).eq("id", params.id);
    setBusy(false);
    load();
  }

  async function handleCloseExam() {
    if (!confirm("إغلاق الاختبار نهائياً؟ سيتم تسليم كل المحاولات الجارية تلقائياً.")) return;
    setBusy(true);
    const supabase = (await import("@/lib/supabase/client")).createClient();
    await supabase.from("exams").update({ status: "closed" }).eq("id", params.id);
    // إنهاء كل المحاولات الجارية
    for (const a of data?.attempts || []) {
      if (a.status === "in_progress") {
        await fetch(`/api/teacher/attempt/${a.id}/end`, { method: "POST" });
      }
    }
    setBusy(false);
    load();
  }

  async function handleReopenExam() {
    if (!confirm("إعادة فتح الاختبار؟")) return;
    setBusy(true);
    const supabase = (await import("@/lib/supabase/client")).createClient();
    await supabase.from("exams").update({ status: "published", stop_new_attempts: false }).eq("id", params.id);
    setBusy(false);
    load();
  }

  async function handleExtend() {
    if (!showExtend || extendMin <= 0) return;
    setBusy(true);
    const res = await fetch(`/api/teacher/attempt/${showExtend.id}/extend`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ minutes: extendMin }),
    });
    const result = await res.json().catch(() => null) as {
      error?: string;
      notification?: { sent?: boolean };
    } | null;
    setBusy(false);
    if (!res.ok) return alert(result?.error || "فشل تمديد الوقت");
    setShowExtend(null);
    load();
    if (result?.notification?.sent !== true) {
      alert("تم تمديد الوقت، لكن تعذر تأكيد إرسال إشعار للمعلم.");
    }
  }

  async function handleEnd(attempt: AttemptForAction) {
    if (!confirm(`إنهاء محاولة ${attempt.student_name} وتصحيحها الآن؟`)) return;
    setBusy(true);
    const res = await fetch(`/api/teacher/attempt/${attempt.id}/end`, { method: "POST" });
    setBusy(false);
    if (!res.ok) return alert("فشل");
    load();
  }

  async function handleRetry(attempt: AttemptForAction) {
    if (!confirm(`السماح لـ ${attempt.student_name} بمحاولة جديدة؟ سيتم مسح إجاباته الحالية.`)) return;
    setBusy(true);
    const res = await fetch(`/api/teacher/attempt/${attempt.id}/allow-retry`, { method: "POST" });
    setBusy(false);
    if (!res.ok) return alert("فشل");
    load();
  }

  async function sendIndividual() {
    if (!showIndivMsg || !indivBody.trim()) return;
    setBusy(true);
    const res = await fetch(`/api/teacher/attempt/${showIndivMsg.id}/message`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "رسالة من المدرس", message: indivBody }),
    });
    setBusy(false);
    if (!res.ok) return alert("فشل الإرسال");
    setShowIndivMsg(null); setIndivBody("");
    alert("تم إرسال الرسالة");
  }

  async function openMessages() {
    const t = await getTemplates();
    setTemplates(t);
    setShowMsg(true);
  }

  async function sendBroadcast() {
    if (!msgBody.trim()) return;
    setBusy(true);
    const attemptIds = filtered.map(a => a.id);
    const response = await fetch(`/api/teacher/exam/${params.id}/broadcast`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: msgCategory, message: msgBody, attempt_ids: attemptIds }),
    });
    setBusy(false);
    const result = await response.json() as {
      success?: boolean;
      recipients_notified?: number;
      error?: string;
    };
    if (!response.ok || !result.success) {
      alert(result.error || "تعذر إنشاء إشعار الرسالة");
      return;
    }
    setShowMsg(false);
    alert(`تم إنشاء الإشعار بنجاح (${result.recipients_notified ?? 0} إشعار).`);
  }

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (!data) return <Card><p className="text-danger">تعذر تحميل البيانات</p></Card>;

  const filtered = data.attempts.filter(a => {
    if (filter === "all") return true;
    if (filter === "in_progress") return a.status === "in_progress";
    if (filter === "submitted") return a.status === "submitted" || a.status === "graded";
    if (filter === "offline") return a.status === "in_progress" && !a.is_online;
    return true;
  });

  function formatTime(sec: number): string {
    if (sec <= 0) return "انتهى";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href={`/teacher/exams/${params.id}`} className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
          <div>
            <h1 className="text-2xl font-bold">غرفة المراقبة</h1>
            <p className="text-sm text-brand-silver">{data.exam.title}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setAutoRefresh(!autoRefresh)} className={autoRefresh ? "text-emerald-500" : ""}>
            {autoRefresh ? "✓ تحديث تلقائي" : "○ توقف"}
          </Button>
          <Button variant="secondary" size="sm" onClick={load} className="gap-1"><IconRefresh className="h-4 w-4" /> تحديث</Button>
          <Button onClick={openMessages} className="gap-1"><IconMessage className="h-4 w-4" /> رسالة جماعية</Button>
          {data.exam.status === "published" && (
            <>
              <Button variant="secondary" size="sm" onClick={handleStopNew} loading={busy}>إيقاف دخول جديد</Button>
              <Button variant="danger" size="sm" onClick={handleCloseExam} loading={busy}>إغلاق الاختبار</Button>
            </>
          )}
          {data.exam.status === "closed" && (
            <Button variant="success" size="sm" onClick={handleReopenExam} loading={busy}>إعادة الفتح</Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="المشاركون" value={data.stats.total} icon={<IconUsers />} />
        <StatCard label="يؤدون الآن" value={data.stats.in_progress} icon={<IconClock />} tone="warning" />
        <StatCard label="سلّموا" value={data.stats.submitted} icon={<IconCheckCircle />} tone="success" />
        <StatCard label="منقطع" value={data.stats.offline} icon={<IconAlert />} tone="danger" />
        <StatCard label="مقاعد متبقية" value={data.stats.not_started} icon={<IconUsers />} />
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap gap-2 items-center">
          <button onClick={() => setFilter("all")} className={`px-3 py-1.5 rounded-lg text-xs ${filter === "all" ? "bg-brand-purple text-white" : "bg-surface-raised"}`}>الكل ({data.stats.total})</button>
          <button onClick={() => setFilter("in_progress")} className={`px-3 py-1.5 rounded-lg text-xs ${filter === "in_progress" ? "bg-amber-500 text-white" : "bg-surface-raised"}`}>جاري ({data.stats.in_progress})</button>
          <button onClick={() => setFilter("submitted")} className={`px-3 py-1.5 rounded-lg text-xs ${filter === "submitted" ? "bg-emerald-500 text-white" : "bg-surface-raised"}`}>سلّم ({data.stats.submitted})</button>
          <button onClick={() => setFilter("offline")} className={`px-3 py-1.5 rounded-lg text-xs ${filter === "offline" ? "bg-rose-500 text-white" : "bg-surface-raised"}`}>منقطع ({data.stats.offline})</button>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <IconUsers className="h-12 w-12 mx-auto text-brand-silver opacity-30 mb-3" />
            <p className="text-sm text-brand-silver">لا يوجد طلاب في هذه الفئة بعد</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(a => {
              const progress = a.total_questions > 0 ? Math.round((a.answers_count / a.total_questions) * 100) : 0;
              return (
                <div key={a.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className={`h-2.5 w-2.5 rounded-full ${a.is_online ? "bg-emerald-500 animate-pulse" : a.status === "in_progress" ? "bg-amber-500" : "bg-brand-silver"}`} />
                    <div className="flex-1 min-w-[120px]">
                      <Link href={`/teacher/exams/${params.id}/attempts/${a.id}`} className="font-medium hover:text-brand-purple">{a.student_name}</Link>
                      <p className="text-xs text-brand-silver">{a.answers_count}/{a.total_questions} إجابة • {progress}%</p>
                    </div>
                    <Badge tone={a.status === "in_progress" ? "warning" : a.status === "graded" ? "success" : "brand"}>
                      {a.status === "in_progress" ? "يؤدي" : a.status === "graded" ? "مصحح" : "سلّم"}
                    </Badge>
                    {a.status === "in_progress" && (
                      <span className={`text-xs font-mono px-2 py-1 rounded ${a.remaining_seconds < 300 ? "bg-rose-500/10 text-rose-500" : "bg-surface-raised text-brand-silver"}`}>
                        {formatTime(a.remaining_seconds)}
                      </span>
                    )}
                    {a.score != null && <Badge tone="brand">{Number(a.score)}/{Number(a.total_points)}</Badge>}
                    {eventStats[a.id] && eventStats[a.id].criticals + eventStats[a.id].warnings > 0 && (
                      <Badge tone={eventStats[a.id].criticals > 0 ? "danger" : "warning"}>
                        ⚠ {eventStats[a.id].criticals + eventStats[a.id].warnings}
                      </Badge>
                    )}
                    {a.status === "in_progress" && (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => { setShowIndivMsg(a); setIndivBody(""); }}>رسالة</Button>
                        <Button size="sm" variant="secondary" onClick={() => { setShowExtend(a); setExtendMin(10); }}>تمديد</Button>
                        <Button size="sm" variant="danger" onClick={() => handleEnd(a)} loading={busy}>إنهاء</Button>
                      </>
                    )}
                    {(a.status === "graded" || a.status === "submitted") && (
                      <Button size="sm" variant="secondary" onClick={() => handleRetry(a)}>إعادة</Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal open={!!showExtend} onClose={() => setShowExtend(null)} title="تمديد وقت"
        footer={<><Button variant="secondary" onClick={() => setShowExtend(null)}>إلغاء</Button><Button onClick={handleExtend} loading={busy}>تمديد</Button></>}>
        <p className="text-sm mb-3">الطالب: <b>{showExtend?.student_name}</b></p>
        <Input label="دقائق إضافية" type="number" min={1} max={120} value={extendMin} onChange={e => setExtendMin(Number(e.target.value))} />
      </Modal>

      <Modal open={!!showIndivMsg} onClose={() => setShowIndivMsg(null)} title={`رسالة لـ ${showIndivMsg?.student_name || ""}`}
        footer={<><Button variant="secondary" onClick={() => setShowIndivMsg(null)}>إلغاء</Button><Button onClick={sendIndividual} loading={busy}>إرسال</Button></>}>
        <textarea className="w-full rounded-lg border border-border bg-surface-raised p-3 text-sm min-h-24"
          value={indivBody} onChange={e => setIndivBody(e.target.value)} placeholder="نص الرسالة..." />
      </Modal>

      <Modal open={showMsg} onClose={() => setShowMsg(false)} title="إرسال رسالة جماعية" size="lg"
        footer={<><Button variant="secondary" onClick={() => setShowMsg(false)}>إلغاء</Button><Button onClick={sendBroadcast} loading={busy}>إرسال للطلاب ({filtered.length})</Button></>}>
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium mb-2 block">اختر قالب جاهز:</label>
            <select className="h-10 w-full rounded-lg border border-border bg-surface-raised px-3 text-sm" onChange={e => { const t = templates.find(x => x.id === e.target.value); if (t) { setMsgBody(t.body); setMsgCategory(t.category); } }}>
              <option value="">— اختر —</option>
              {templates.map(t => <option key={t.id} value={t.id}>{t.category} - {t.title}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">نص الرسالة</label>
            <textarea className="min-h-24 w-full rounded-lg border border-border bg-surface-raised p-3 text-sm"
              value={msgBody} onChange={e => setMsgBody(e.target.value)}
              placeholder="يمكنك استخدام {student_name} و {exam_title}" />
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function MonitoringPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <MonitoringPageInner />
    </Suspense>
  );
}
