"use client";
import { useEffect, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import { IconUsers, IconSearch } from "@/components/ui/Icons";

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data } = await supabase.from("students").select("id, full_name, student_code, class_name, created_at, teacher_id").order("created_at", { ascending: false }).limit(200);
      setStudents(data ?? []);
      setLoading(false);
    })();
  }, []);

  const filtered = students.filter(s => s.full_name.includes(q) || s.student_code.includes(q));

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">إدارة الطلاب</h1>
        <p className="text-sm text-brand-silver">{students.length} طالب في المنصة</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="إجمالي الطلاب" value={students.length} icon={<IconUsers />} />
        <StatCard label="الصفوف" value={new Set(students.map(s => s.class_name).filter(Boolean)).size} icon={<IconUsers />} tone="brand" />
      </div>

      <Card>
        <div className="mb-4 max-w-md relative">
          <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-silver" />
          <Input placeholder="بحث بالاسم أو الرقم..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
        </div>

        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : filtered.length === 0 ? <p className="text-sm text-brand-silver text-center py-8">لا يوجد طلاب</p>
        : (
          <div className="space-y-2">
            {filtered.map(s => (
              <div key={s.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border">
                <div>
                  <p className="font-medium text-sm">{s.full_name}</p>
                  <p className="text-xs text-brand-silver">{s.student_code} • {s.class_name || "بدون صف"}</p>
                </div>
                <p className="text-xs text-brand-silver">{new Date(s.created_at).toLocaleDateString("ar")}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
