"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getGroupStudentIds, addStudentToGroup, removeStudentFromGroup } from "@/lib/services/groups";
import { getMyStudents, type StudentRow } from "@/lib/services/students";
import { createClient } from "@/lib/supabase/client";
import { IconArrowRight, IconSearch, IconUsers, IconPlus, IconTrash } from "@/components/ui/Icons";

function GroupDetailPageInner() {
  const params = useParams<{ id: string }>();
  const [group, setGroup] = useState<any>(null);
  const [allStudents, setAllStudents] = useState<StudentRow[]>([]);
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  async function load() {
    setLoading(true);
    const supabase = createClient();
    const [g, all, members] = await Promise.all([
      supabase.from("groups").select("*").eq("id", params.id).single(),
      getMyStudents(),
      getGroupStudentIds(params.id),
    ]);
    setGroup(g.data);
    setAllStudents(all.data ?? []);
    setMemberIds(members.data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, [params.id]);

  async function toggleStudent(id: string) {
    if (memberIds.includes(id)) await removeStudentFromGroup(params.id, id);
    else await addStudentToGroup(params.id, id);
    load();
  }

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (!group) return <Card><p className="text-danger">المجموعة غير موجودة</p></Card>;

  const members = allStudents.filter(s => memberIds.includes(s.id));
  const nonMembers = allStudents.filter(s => !memberIds.includes(s.id)).filter(s => s.full_name.includes(q) || s.student_code.includes(q));

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/teacher/groups" className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
        <div>
          <h1 className="text-2xl font-bold">{group.name}</h1>
          <p className="text-sm text-brand-silver">{group.description || "بدون وصف"}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="أعضاء المجموعة" value={members.length} icon={<IconUsers />} tone="brand" />
        <StatCard label="متاحون للإضافة" value={allStudents.length - members.length} icon={<IconPlus />} tone="success" />
      </div>

      <Card>
        <h2 className="font-semibold mb-4">أعضاء المجموعة ({members.length})</h2>
        {members.length === 0 ? (
          <p className="text-sm text-brand-silver text-center py-6">لا يوجد أعضاء بعد. أضف طلاباً من الأسفل.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {members.map(s => (
              <div key={s.id} className="flex items-center justify-between rounded-lg bg-surface-raised p-3">
                <div>
                  <p className="font-medium text-sm">{s.full_name}</p>
                  <p className="text-xs text-brand-silver">{s.student_code}</p>
                </div>
                <Button size="sm" variant="danger" onClick={() => toggleStudent(s.id)}><IconTrash /></Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
          <h2 className="font-semibold">إضافة طلاب</h2>
          <div className="relative max-w-xs w-full">
            <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
            <Input placeholder="بحث..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
          </div>
        </div>
        {nonMembers.length === 0 ? (
          <p className="text-sm text-brand-silver text-center py-6">
            {allStudents.length === 0 ? "لا يوجد طلاب. " : "كل طلابك في هذه المجموعة. "}
            <Link href="/teacher/students" className="text-brand-purple hover:underline">إدارة الطلاب</Link>
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {nonMembers.map(s => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="font-medium text-sm">{s.full_name}</p>
                  <p className="text-xs text-brand-silver">{s.student_code}</p>
                </div>
                <Button size="sm" onClick={() => toggleStudent(s.id)} className="gap-1"><IconPlus className="h-3.5 w-3.5" /> إضافة</Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function GroupDetailPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <GroupDetailPageInner />
    </Suspense>
  );
}
