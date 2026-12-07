"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import {
  getMyQuestionBank, createQuestionBankItem, deleteQuestionBankItem,
  questionTypeLabel, difficultyLabel, type QuestionBankRow
} from "@/lib/services/question-bank";
import { IconSearch, IconPlus, IconTrash, IconCopy, IconLayers } from "@/components/ui/Icons";

export default function QuestionBankPage() {
  const [items, setItems] = useState<QuestionBankRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "", text: "", question_type: "mcq" as "mcq" | "truefalse",
    options: [{ id: "o1", text: "" }, { id: "o2", text: "" }],
    correctIdx: 0, correctBool: true, points: 1, difficulty: "medium",
  });
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [confirmDel, setConfirmDel] = useState<QuestionBankRow | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await getMyQuestionBank();
    setItems(data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function openAdd() {
    setForm({ title: "", text: "", question_type: "mcq", options: [{ id: "o1", text: "" }, { id: "o2", text: "" }], correctIdx: 0, correctBool: true, points: 1, difficulty: "medium" });
    setFormErr(""); setShowForm(true);
  }

  async function save() {
    setFormErr("");
    if (form.title.trim().length < 2) return setFormErr("العنوان مطلوب");
    if (form.text.trim().length < 2) return setFormErr("نص السؤال مطلوب");
    setSaving(true);
    const payload = form.question_type === "mcq"
      ? { title: form.title, question_type: "mcq" as const, content: { text: form.text, options: form.options }, correct_answer: { optionId: form.options[form.correctIdx].id }, default_points: form.points, difficulty: form.difficulty as any }
      : { title: form.title, question_type: "truefalse" as const, content: { text: form.text }, correct_answer: { bool: form.correctBool }, default_points: form.points, difficulty: form.difficulty as any };
    const { error } = await createQuestionBankItem(payload);
    setSaving(false);
    if (error) return setFormErr(error);
    setShowForm(false); load();
  }

  async function duplicate(item: QuestionBankRow) {
    setSaving(true);
    await createQuestionBankItem({
      title: `${item.title} (نسخة)`, question_type: item.question_type as any,
      content: item.content, correct_answer: item.correct_answer as any,
      default_points: Number(item.default_points), difficulty: item.difficulty as any,
    });
    setSaving(false); load();
  }

  async function doDelete() {
    if (!confirmDel) return;
    setSaving(true);
    await deleteQuestionBankItem(confirmDel.id);
    setSaving(false); setConfirmDel(null); load();
  }

  const filtered = useMemo(() => items.filter(i =>
    (i.title.includes(q) || i.content.text.includes(q)) &&
    (typeFilter === "all" || i.question_type === typeFilter)
  ), [items, q, typeFilter]);

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">بنك الأسئلة</h1>
          <p className="text-sm text-brand-silver">{items.length} سؤال محفوظ</p>
        </div>
        <Button onClick={openAdd} className="gap-2"><IconPlus className="h-4 w-4" /> سؤال جديد</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="إجمالي الأسئلة" value={items.length} icon={<IconLayers />} />
        <StatCard label="اختيار متعدد" value={items.filter(i => i.question_type === "mcq").length} icon={<IconLayers />} tone="brand" />
        <StatCard label="صح/خطأ" value={items.filter(i => i.question_type === "truefalse").length} icon={<IconLayers />} tone="success" />
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
            <Input placeholder="بحث..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
          </div>
          <select className="h-10 rounded-xl border border-border bg-surface-raised px-3 text-sm" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">كل الأنواع</option>
            <option value="mcq">اختيار متعدد</option>
            <option value="truefalse">صح/خطأ</option>
          </select>
        </div>

        {loading ? (
          <div className="grid gap-3">
            {[1,2,3].map(i => <div key={i} className="h-24 rounded-xl bg-surface-raised animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <IconLayers className="h-14 w-14 mx-auto text-brand-silver opacity-30 mb-3" />
            <p className="font-medium">لا توجد أسئلة</p>
            <p className="text-xs text-brand-silver mt-1">ابدأ بإضافة أسئلة لاستخدامها في اختباراتك</p>
            <Button className="mt-5 gap-2" onClick={openAdd}><IconPlus className="h-4 w-4" /> إضافة سؤال</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(item => (
              <div key={item.id} className="group rounded-xl border border-border bg-surface p-4 transition-all hover:border-brand-purple/30 hover:shadow-md">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1">
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-sm text-brand-silver mt-1">{item.content.text}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge tone="brand">{questionTypeLabel(item.question_type)}</Badge>
                    <Badge tone="gray">{difficultyLabel(item.difficulty)}</Badge>
                    <Badge tone="info">{item.default_points} نقطة</Badge>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-border">
                  <span className="text-xs text-brand-silver">{new Date(item.created_at).toLocaleDateString("ar")}</span>
                  <div className="flex gap-1">
                    <Link href={`/teacher/question-bank/add-to-exam?qid=${item.id}`}>
                      <Button size="sm" variant="ghost" className="gap-1">أضف لاختبار</Button>
                    </Link>
                    <Button size="sm" variant="ghost" onClick={() => duplicate(item)} loading={saving}><IconCopy /></Button>
                    <Button size="sm" variant="danger" onClick={() => setConfirmDel(item)}><IconTrash /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="سؤال جديد" size="lg"
        footer={<><Button variant="secondary" onClick={() => setShowForm(false)}>إلغاء</Button><Button onClick={save} loading={saving}>حفظ</Button></>}>
        <div className="space-y-3">
          <Input label="عنوان السؤال *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          <div>
            <label className="text-sm font-medium mb-1 block">نص السؤال *</label>
            <textarea className="w-full rounded-xl border border-border bg-surface-raised p-3 text-sm" rows={2} value={form.text} onChange={e => setForm({ ...form, text: e.target.value })} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">النوع</label>
            <select className="h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm" value={form.question_type} onChange={e => setForm({ ...form, question_type: e.target.value as "mcq" | "truefalse" })}>
              <option value="mcq">اختيار متعدد</option>
              <option value="truefalse">صح/خطأ</option>
            </select>
          </div>
          {form.question_type === "mcq" && (
            <div>
              <label className="text-sm font-medium mb-2 block">الخيارات</label>
              {form.options.map((o, i) => (
                <div key={o.id} className="flex items-center gap-2 mb-2">
                  <input type="radio" name="correct" checked={form.correctIdx === i} onChange={() => setForm({ ...form, correctIdx: i })} className="accent-brand-purple" />
                  <input className="flex-1 rounded-lg border border-border bg-surface-raised px-2 py-1.5 text-sm" value={o.text}
                    onChange={e => setForm({ ...form, options: form.options.map((x, xi) => xi === i ? { ...x, text: e.target.value } : x) })} />
                  {form.options.length > 2 && <button onClick={() => setForm({ ...form, options: form.options.filter((_, xi) => xi !== i) })} className="text-danger text-xs">حذف</button>}
                </div>
              ))}
              <Button size="sm" variant="ghost" onClick={() => setForm({ ...form, options: [...form.options, { id: `o${Date.now()}`, text: "" }] })}>+ خيار</Button>
            </div>
          )}
          {form.question_type === "truefalse" && (
            <div>
              <label className="text-sm font-medium mb-2 block">الإجابة الصحيحة</label>
              <div className="flex gap-3 text-sm">
                <label className="flex items-center gap-1"><input type="radio" checked={form.correctBool} onChange={() => setForm({ ...form, correctBool: true })} className="accent-brand-purple" /> صح</label>
                <label className="flex items-center gap-1"><input type="radio" checked={!form.correctBool} onChange={() => setForm({ ...form, correctBool: false })} className="accent-brand-purple" /> خطأ</label>
              </div>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="الدرجة" type="number" min={1} value={form.points} onChange={e => setForm({ ...form, points: Number(e.target.value) })} />
            <div>
              <label className="text-sm font-medium mb-1 block">الصعوبة</label>
              <select className="h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm" value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })}>
                <option value="easy">سهل</option>
                <option value="medium">متوسط</option>
                <option value="hard">صعب</option>
              </select>
            </div>
          </div>
          {formErr && <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">{formErr}</p>}
        </div>
      </Modal>

      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title="حذف السؤال"
        footer={<><Button variant="secondary" onClick={() => setConfirmDel(null)}>إلغاء</Button><Button variant="danger" onClick={doDelete} loading={saving}>حذف</Button></>}>
        <p className="text-sm">سيُحذف السؤال نهائياً: <b>{confirmDel?.title}</b></p>
      </Modal>
    </div>
  );
}
