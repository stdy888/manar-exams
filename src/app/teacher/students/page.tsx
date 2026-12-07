"use client";
import { useEffect, useRef, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { DataTable } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { getMyStudents, createStudent, updateStudent, deleteStudent, type StudentRow } from "@/lib/services/students";
import { IconSearch, IconPlus, IconUpload, IconDownload, IconEdit, IconTrash, IconUsers } from "@/components/ui/Icons";

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [form, setForm] = useState({ full_name: "", student_code: "", class_name: "" });
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [confirmDel, setConfirmDel] = useState<StudentRow | null>(null);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    const { data } = await getMyStudents();
    setStudents(data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function openAdd() { setEditing(null); setForm({ full_name: "", student_code: "", class_name: "" }); setFormErr(""); setShowForm(true); }
  function openEdit(s: StudentRow) { setEditing(s); setForm({ full_name: s.full_name, student_code: s.student_code, class_name: s.class_name || "" }); setFormErr(""); setShowForm(true); }

  async function save() {
    setFormErr("");
    if (form.full_name.trim().length < 2) return setFormErr("الاسم مطلوب");
    if (form.student_code.trim().length < 2) return setFormErr("رقم الطالب مطلوب");
    setSaving(true);
    const { error } = editing ? await updateStudent(editing.id, form) : await createStudent(form);
    setSaving(false);
    if (error) return setFormErr(error);
    setShowForm(false); load();
  }

  async function doDelete() {
    if (!confirmDel) return;
    setSaving(true);
    await deleteStudent(confirmDel.id);
    setSaving(false);
    setConfirmDel(null); load();
  }

  function exportCSV() {
    const headers = ["الاسم", "رقم الطالب", "الصف", "تاريخ الإضافة"];
    const rows = students.map(s => [s.full_name, s.student_code, s.class_name || "", new Date(s.created_at).toLocaleDateString("ar")]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `students_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) { setImporting(false); return alert("الملف فارغ"); }
    const rows = lines.slice(1).map(l => {
      const cols = l.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g)?.map(c => c.replace(/^"|"$/g, "").replace(/""/g, '"').trim()) || [];
      return { full_name: cols[0] || "", student_code: cols[1] || "", class_name: cols[2] || "" };
    });

    let ok = 0, fail = 0, dup = 0;
    const existing = new Set(students.map(s => s.student_code));
    for (const r of rows) {
      if (!r.full_name || !r.student_code) { fail++; continue; }
      if (existing.has(r.student_code)) { dup++; continue; }
      const { error } = await createStudent(r);
      if (error) fail++; else { ok++; existing.add(r.student_code); }
    }
    setImporting(false);
    if (fileRef.current) fileRef.current.value = "";
    setImportReport({ ok, fail, dup, total: rows.length });
    load();
  }

  const filtered = students.filter(s => s.full_name.includes(q) || s.student_code.includes(q));

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">الطلاب</h1>
          <p className="text-sm text-brand-silver">{students.length} طالب</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />
          <Button variant="secondary" onClick={() => fileRef.current?.click()} loading={importing} className="gap-2"><IconUpload className="h-4 w-4" /> استيراد CSV</Button>
          <Button variant="secondary" onClick={exportCSV} className="gap-2"><IconDownload className="h-4 w-4" /> تصدير</Button>
          <Button onClick={openAdd} className="gap-2"><IconPlus className="h-4 w-4" /> إضافة</Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="إجمالي الطلاب" value={students.length} icon={<IconUsers />} />
        <StatCard label="الصفوف" value={new Set(students.map(s => s.class_name).filter(Boolean)).size} icon={<IconUsers />} tone="success" />
        <StatCard label="عرض النتائج" value={filtered.length} icon={<IconSearch />} tone="warning" />
      </div>

      <Card>
        <div className="mb-4 max-w-sm relative">
          <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
          <Input placeholder="بحث بالاسم أو الرقم..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
        </div>

        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : filtered.length === 0 ? (
          <div className="text-center py-16">
            <IconUsers className="h-12 w-12 mx-auto text-brand-silver opacity-40 mb-3" />
            <p className="font-medium">لا يوجد طلاب بعد</p>
            <div className="flex justify-center gap-2 mt-4">
              <Button onClick={openAdd}>+ إضافة طالب</Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>استيراد CSV</Button>
            </div>
          </div>
        ) : (
          <DataTable
            columns={[
              { key: "full_name", header: "الاسم" },
              { key: "student_code", header: "رقم الطالب" },
              { key: "class_name", header: "الصف", render: s => s.class_name || "—" },
              { key: "created_at", header: "تاريخ الإضافة", render: s => new Date(s.created_at).toLocaleDateString("ar") },
              { key: "actions", header: "", render: s => (
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(s)}><IconEdit /></Button>
                  <Button size="sm" variant="danger" onClick={() => setConfirmDel(s)}><IconTrash /></Button>
                </div>
              ) },
            ]}
            data={filtered}
          />
        )}
      </Card>

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editing ? "تعديل طالب" : "إضافة طالب"}
        footer={<><Button variant="secondary" onClick={() => setShowForm(false)}>إلغاء</Button><Button onClick={save} loading={saving}>حفظ</Button></>}>
        <div className="space-y-3">
          <Input label="الاسم الكامل *" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
          <Input label="رقم الطالب *" value={form.student_code} onChange={e => setForm({ ...form, student_code: e.target.value })} placeholder="S-001" />
          <Input label="الصف (اختياري)" value={form.class_name} onChange={e => setForm({ ...form, class_name: e.target.value })} />
          {formErr && <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">{formErr}</p>}
        </div>
      </Modal>

      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title="حذف الطالب"
        footer={<><Button variant="secondary" onClick={() => setConfirmDel(null)}>إلغاء</Button><Button variant="danger" onClick={doDelete} loading={saving}>حذف</Button></>}>
        <p className="text-sm">سيُحذف <b>{confirmDel?.full_name}</b> نهائياً.</p>
      </Modal>

      <Modal open={!!importReport} onClose={() => setImportReport(null)} title="تقرير الاستيراد">
        {importReport && (
          <div className="space-y-2 text-sm">
            <p><b>إجمالي الصفوف:</b> {importReport.total}</p>
            <p className="text-success"><b>تم بنجاح:</b> {importReport.ok}</p>
            <p className="text-warning"><b>مكررة:</b> {importReport.dup}</p>
            <p className="text-danger"><b>فشلت:</b> {importReport.fail}</p>
            <div className="mt-4 rounded-lg bg-surface-raised p-3 text-xs text-brand-silver">
              <p className="font-medium mb-1">صيغة CSV المطلوبة:</p>
              <p dir="ltr" className="font-mono">full_name,student_code,class_name</p>
              <p dir="ltr" className="font-mono">أحمد محمد,S-001,الصف الأول</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
