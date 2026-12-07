"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { getProfilesByRole } from "@/lib/services/profiles";
import type { ProfileRow } from "@/types/db";
import { IconSearch, IconPlus } from "@/components/ui/Icons";

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data, error } = await getProfilesByRole("teacher");
      setLoading(false);
      if (error) setError(error); else setTeachers(data ?? []);
    })();
  }, []);

  const filtered = teachers.filter((t) => (t.full_name || "").includes(q));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">إدارة المدرسين</h1>
          <p className="text-sm text-brand-silver">قائمة بجميع المدرسين المسجلين في المنصة.</p>
        </div>
        <Link href="/admin/teachers/add">
          <Button className="gap-2">
            <IconPlus className="h-4 w-4" /> إضافة مدرس
          </Button>
        </Link>
      </div>

      <Card>
        <div className="mb-6 max-w-sm relative">
          <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-silver" />
          <Input placeholder="ابحث بالاسم..." value={q} onChange={(e) => setQ(e.target.value)} className="pr-10" />
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        ) : error ? (
          <p className="py-8 text-center text-danger">{error}</p>
        ) : (
          <DataTable
            columns={[
              { key: "full_name", header: "الاسم", render: (t) => t.full_name || "—" },
              { key: "id", header: "المعرف", render: (t) => <span className="font-mono text-xs text-brand-silver">{t.id.slice(0, 8)}...</span> },
              { key: "role", header: "الدور", render: () => <Badge tone="success">مدرّس</Badge> },
              { key: "created_at", header: "تاريخ الانضمام", render: (t) => new Date(t.created_at).toLocaleDateString("ar") },
            ]}
            data={filtered}
            empty="لا يوجد مدرسون مسجلون بعد."
          />
        )}
      </Card>
    </div>
  );
}
