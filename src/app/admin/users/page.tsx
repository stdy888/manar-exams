"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { getAllProfiles, roleLabel, roleTone } from "@/lib/services/profiles";
import type { ProfileRow } from "@/types/db";
import { IconSearch } from "@/components/ui/Icons";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selected, setSelected] = useState<ProfileRow | null>(null);

  async function load() {
    setLoading(true); setError(null);
    const { data, error } = await getAllProfiles();
    setLoading(false);
    if (error) setError(error); else setUsers(data ?? []);
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => users.filter((u) => {
    const matchQ = (u.full_name || "").includes(q) || u.id.includes(q);
    const matchR = roleFilter === "all" || u.role === roleFilter;
    return matchQ && matchR;
  }), [users, q, roleFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">إدارة المستخدمين</h1>
        <p className="text-sm text-brand-silver">عرض وإدارة جميع حسابات المنصة.</p>
      </div>

      <Card>
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-silver" />
            <Input placeholder="ابحث بالاسم أو المعرف..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
          </div>
          <select
            className="h-11 rounded-xl border border-border bg-surface-raised px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-purple/20"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">كل الأدوار</option>
            <option value="platform_admin">مالك المنصة</option>
            <option value="teacher">مدرّس</option>
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        ) : error ? (
          <div className="py-8 text-center"><p className="text-danger">{error}</p><Button onClick={load} className="mt-3">إعادة المحاولة</Button></div>
        ) : (
          <DataTable
            columns={[
              { key: "full_name", header: "الاسم", render: (u) => u.full_name || "—" },
              { key: "id", header: "المعرف", render: (u) => <span className="font-mono text-xs text-brand-silver">{u.id.slice(0, 8)}...</span> },
              { key: "role", header: "الدور", render: (u) => <Badge tone={roleTone(u.role)}>{roleLabel(u.role)}</Badge> },
              { key: "created_at", header: "تاريخ التسجيل", render: (u) => new Date(u.created_at).toLocaleDateString("ar") },
              { key: "actions", header: "", render: (u) => <Button size="sm" variant="ghost" onClick={() => setSelected(u)}>عرض</Button> },
            ]}
            data={filtered}
            empty="لا يوجد مستخدمون مطابقون لبحثك."
          />
        )}
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="تفاصيل المستخدم">
        {selected && (
          <div className="space-y-3 text-sm">
            <Row label="الاسم" value={selected.full_name || "—"} />
            <Row label="معرف المستخدم" value={selected.id} mono />
            <Row label="الدور" value={roleLabel(selected.role)} />
            <Row label="تاريخ الانضمام" value={new Date(selected.created_at).toLocaleString("ar")} />
          </div>
        )}
      </Modal>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between border-b border-border py-2 last:border-none">
      <span className="text-brand-silver">{label}</span>
      <span className={`text-left ${mono ? "font-mono text-xs" : "font-medium"}`}>{value}</span>
    </div>
  );
}
