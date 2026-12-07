"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { getMyGroups, createGroup, updateGroup, deleteGroup, type GroupRow } from "@/lib/services/groups";
import { IconPlus, IconSearch } from "@/components/ui/Icons";

export default function GroupsPage() {
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<GroupRow | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [confirmDel, setConfirmDel] = useState<GroupRow | null>(null);

  async function load() {
    setLoading(true); setError(null);
    const { data, error } = await getMyGroups();
    setLoading(false);
    if (error) setError(error); else setGroups(data ?? []);
  }
  useEffect(() => { load(); }, []);

  function openAdd() {
    setEditing(null); setForm({ name: "", description: "" }); setFormErr(""); setShowForm(true);
  }
  function openEdit(g: GroupRow) {
    setEditing(g); setForm({ name: g.name, description: g.description || "" }); setFormErr(""); setShowForm(true);
  }

  async function save() {
    setFormErr("");
    if (form.name.trim().length < 2) return setFormErr("اسم المجموعة مطلوب");
    setSaving(true);
    const { error } = editing
      ? await updateGroup(editing.id, form.name, form.description)
      : await createGroup(form.name, form.description);
    setSaving(false);
    if (error) return setFormErr(error);
    setShowForm(false); load();
  }

  async function doDelete() {
    if (!confirmDel) return;
    setSaving(true);
    const { error } = await deleteGroup(confirmDel.id);
    setSaving(false);
    setConfirmDel(null);
    if (error) return alert(error);
    load();
  }

  const filtered = groups.filter(g => g.name.includes(q));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">المجموعات</h1>
          <p className="text-sm text-brand-silver">{groups.length} مجموعة</p>
        </div>
        <Button onClick={openAdd} className="gap-2"><IconPlus className="h-4 w-4" /> مجموعة جديدة</Button>
      </div>

      <Card>
        <div className="mb-4 max-w-sm relative">
          <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
          <Input placeholder="ابحث باسم المجموعة..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
        </div>

        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : error ? <div className="text-center p-6"><p className="text-danger">{error}</p><Button onClick={load} className="mt-3">إعادة</Button></div>
        : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center">
            <p className="text-3xl">👥</p>
            <p className="mt-2 font-medium">لا توجد مجموعات بعد</p>
            <Button className="mt-4" onClick={openAdd}>+ إنشاء أول مجموعة</Button>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map(g => (
              <div key={g.id} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold">{g.name}</p>
                    {g.description && <p className="text-xs text-brand-silver mt-1 line-clamp-2">{g.description}</p>}
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-brand-silver">
                  <span>👤 {g.students_count} طالب</span>
                  <div className="flex gap-1">
                    <Link href={`/teacher/groups/${g.id}`}><Button size="sm" variant="ghost">إدارة</Button></Link>
                    <Button size="sm" variant="ghost" onClick={() => openEdit(g)}>تعديل</Button>
                    <Button size="sm" variant="danger" onClick={() => setConfirmDel(g)}>حذف</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editing ? "تعديل مجموعة" : "مجموعة جديدة"}
        footer={<><Button variant="secondary" onClick={() => setShowForm(false)}>إلغاء</Button><Button onClick={save} loading={saving}>حفظ</Button></>}>
        <div className="space-y-3">
          <Input label="اسم المجموعة *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="مثال: شعبة أ" />
          <div>
            <label className="text-sm font-medium">الوصف</label>
            <textarea className="mt-1 w-full rounded-xl border border-border bg-surface-raised p-2 text-sm" rows={2}
              value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          {formErr && <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">{formErr}</p>}
        </div>
      </Modal>

      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title="حذف المجموعة"
        footer={<><Button variant="secondary" onClick={() => setConfirmDel(null)}>إلغاء</Button><Button variant="danger" onClick={doDelete} loading={saving}>حذف</Button></>}>
        <p className="text-sm">سيتم حذف "<b>{confirmDel?.name}</b>" نهائياً. لن تُحذف الطلاب أنفسهم، فقط ارتباطهم بالمجموعة.</p>
      </Modal>
    </div>
  );
}
