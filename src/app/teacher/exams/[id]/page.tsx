"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { ShareButton } from "@/components/exam/ShareButton";
import { getExamById, updateExamStatus, deleteExamCascade, duplicateExam, examStatusLabel, examStatusTone } from "@/lib/services/exams";
import { getExamQuestions, deleteQuestion, updateExamPoints, questionTypeLabel, type QuestionRow } from "@/lib/services/questions-extended";
import type { ExamRow } from "@/types/db";
import { IconArrowRight, IconEdit, IconEye, IconCopy, IconTrash, IconPlus, IconCheck } from "@/components/ui/Icons";

type Tab = "overview" | "questions" | "settings";

function ExamDetailPageInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [exam, setExam] = useState<ExamRow | null>(null);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function load() {
    setLoading(true); setError(null);
    const [eRes, qRes] = await Promise.all([getExamById(params.id), getExamQuestions(params.id)]);
    setLoading(false);
    if (eRes.error) return setError(eRes.error);
    setExam(eRes.data);
    setQuestions(qRes.data ?? []);
  }
  useEffect(() => { load(); }, [params.id]);

  async function changeStatus(status: string) {
    if (!exam) return;
    setBusy(true);
    const { error } = await updateExamStatus(exam.id, status);
    setBusy(false);
    if (error) return alert(error);
    load();
  }

  async function handleDuplicate() {
    if (!exam) return;
    if (!confirm("نسخ الاختبار كمسودة جديدة؟")) return;
    setBusy(true);
    const { data, error } = await duplicateExam(exam.id);
    setBusy(false);
    if (error || !data) return alert(error || "فشل");
    router.push(`/teacher/exams/${data.id}`);
  }

  async function handleDelete() {
    if (!exam) return;
    setBusy(true);
    const { error } = await deleteExamCascade(exam.id);
    setBusy(false);
    setConfirmDelete(false);
    if (error) return alert(error);
    router.push("/teacher/exams");
  }

  async function handleDeleteQuestion(qId: string) {
    if (!confirm("حذف السؤال؟")) return;
    await deleteQuestion(qId);
    if (exam) await updateExamPoints(exam.id);
    load();
  }

  function copyShareLink() {
    if (!exam) return;
    const url = `${window.location.origin}/exam/${exam.id}`;
    navigator.clipboard.writeText(url);
    alert("تم نسخ رابط المشاركة:\n" + url);
  }

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (error || !exam) return <Card><p className="text-danger">{error || "غير موجود"}</p><Link href="/teacher/exams"><Button className="mt-3">عودة</Button></Link></Card>;

  const total = questions.reduce((s, q) => s + Number(q.points), 0);

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/teacher/exams" className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold">{exam.title}</h1>
            <Badge tone={examStatusTone(exam.status)}>{examStatusLabel(exam.status)}</Badge>
          </div>
          <p className="text-sm text-brand-silver mt-1">{exam.subject || "بدون مادة"} • {exam.grade_level || "بدون صف"} • {new Date(exam.created_at).toLocaleDateString("ar")}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <ShareButton examId={exam.id} accessMode={exam.access_mode} />
        <Link href={`/teacher/exams/${exam.id}/preview`}><Button variant="secondary">معاينة</Button></Link>
        <Button variant="secondary" onClick={handleDuplicate} loading={busy}>نسخ</Button>
        <Link href={`/teacher/exams/${exam.id}/monitoring`}><Button variant="secondary">المراقبة الحية</Button></Link>
        <Link href={`/teacher/exams/${exam.id}/attempts`}><Button variant="secondary">المحاولات</Button></Link>
        <Link href={`/teacher/exams/${exam.id}/results`}><Button variant="secondary">النتائج</Button></Link>
        <Link href={`/teacher/exams/${exam.id}/analytics`}><Button variant="secondary">تحليلات</Button></Link>
        {exam.status === "draft" && <Button onClick={() => changeStatus("published")} loading={busy}>نشر</Button>}
        {exam.status === "published" && <Button variant="secondary" onClick={() => changeStatus("draft")} loading={busy}>إلغاء النشر</Button>}
        <Button variant="danger" onClick={() => setConfirmDelete(true)}><IconTrash /></Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="الأسئلة" value={questions.length} />
        <StatCard label="الدرجة الكلية" value={total} tone="brand" />
        <StatCard label="المدة" value={`${exam.duration_minutes ?? 0} د`} tone="success" />
        <StatCard label="المحاولات" value={exam.max_attempts} tone="warning" />
      </div>

      <div className="flex border-b border-border">
        {[
          { k: "overview", l: "نظرة عامة" },
          { k: "questions", l: `الأسئلة (${questions.length})` },
          { k: "settings", l: "الإعدادات" },
        ].map(t => (
          <button key={t.k} onClick={() => setTab(t.k as Tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 ${tab === t.k ? "border-brand-purple text-brand-purple" : "border-transparent text-brand-silver hover:text-foreground"}`}>
            {t.l}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <Card>
          <h3 className="font-semibold mb-3">المعلومات</h3>
          <div className="space-y-2 text-sm">
            <Row label="الوصف" value={exam.description || "—"} />
            <Row label="التعليمات" value={exam.instructions || "—"} />
            <Row label="طريقة الوصول" value={exam.access_mode === "code" ? "برمز" : "رابط مفتوح"} />
            <Row label="بداية" value={exam.starts_at ? new Date(exam.starts_at).toLocaleString("ar") : "—"} />
            <Row label="نهاية" value={exam.ends_at ? new Date(exam.ends_at).toLocaleString("ar") : "—"} />
            <Row label="درجة النجاح" value={String(exam.passing_marks ?? 0)} />
          </div>
        </Card>
      )}

      {tab === "questions" && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">الأسئلة</h3>
            <Link href={`/teacher/exams/${exam.id}/questions`}>
              <Button size="sm" className="gap-2"><IconPlus className="h-4 w-4" /> إدارة الأسئلة</Button>
            </Link>
          </div>
          {questions.length === 0 ? (
            <p className="text-center text-brand-silver py-8">لا توجد أسئلة بعد.</p>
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
                    <Button size="sm" variant="danger" onClick={() => handleDeleteQuestion(q.id)}><IconTrash /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "settings" && (
        <Card>
          <Link href={`/teacher/exams/${exam.id}/settings`}>
            <Button>فتح صفحة الإعدادات الكاملة</Button>
          </Link>
        </Card>
      )}

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="تأكيد الحذف"
        footer={<><Button variant="secondary" onClick={() => setConfirmDelete(false)}>إلغاء</Button><Button variant="danger" onClick={handleDelete} loading={busy}>حذف نهائي</Button></>}>
        <p className="text-sm">سيتم حذف الاختبار وكل أسئلته نهائياً. لا يمكن التراجع.</p>
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border py-2 last:border-none">
      <span className="text-brand-silver">{label}</span>
      <span className="text-left max-w-[60%]">{value}</span>
    </div>
  );
}

export default function ExamDetailPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <ExamDetailPageInner />
    </Suspense>
  );
}
