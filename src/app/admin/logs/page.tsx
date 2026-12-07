"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getAuditLogs, type AuditLogEntry } from "@/lib/services/admin-services";
import { IconSearch, IconDownload, IconRefresh } from "@/components/ui/Icons";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  async function load() {
    setLoading(true);
    setLogs(await getAuditLogs(200));
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const filtered = logs.filter(l => 
    l.action.toLowerCase().includes(q.toLowerCase()) ||
    l.entity_type.toLowerCase().includes(q.toLowerCase()) ||
    (l.actor_name || "").includes(q)
  );

  function exportCSV() {
    const headers = ["التاريخ", "المستخدم", "الإجراء", "النوع", "التفاصيل"];
    const rows = filtered.map(l => [
      new Date(l.created_at).toLocaleString("ar"),
      l.actor_name || "—",
      l.action,
      l.entity_type,
      l.details || "",
    ]);
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `audit_logs_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">سجل التدقيق</h1>
          <p className="text-sm text-brand-silver">{logs.length} سجل</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={load} className="gap-1"><IconRefresh className="h-4 w-4" /> تحديث</Button>
          <Button size="sm" variant="secondary" onClick={exportCSV} className="gap-1"><IconDownload className="h-4 w-4" /> تصدير CSV</Button>
        </div>
      </div>

      <Card>
        <div className="mb-4 max-w-md relative">
          <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-silver" />
          <Input placeholder="ابحث بالإجراء أو المستخدم..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
        </div>

        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : filtered.length === 0 ? <p className="text-sm text-brand-silver text-center py-8">لا توجد سجلات مطابقة</p>
        : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-raised">
                <tr>
                  <th className="text-right p-2 font-medium text-xs">التاريخ</th>
                  <th className="text-right p-2 font-medium text-xs">المستخدم</th>
                  <th className="text-right p-2 font-medium text-xs">الإجراء</th>
                  <th className="text-right p-2 font-medium text-xs">النوع</th>
                  <th className="text-right p-2 font-medium text-xs">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(l => (
                  <tr key={l.id} className="hover:bg-surface-raised/50">
                    <td className="p-2 text-xs whitespace-nowrap">{new Date(l.created_at).toLocaleString("ar")}</td>
                    <td className="p-2 text-xs">{l.actor_name || "—"}</td>
                    <td className="p-2"><Badge tone="brand">{l.action}</Badge></td>
                    <td className="p-2 text-xs text-brand-silver">{l.entity_type}</td>
                    <td className="p-2 text-xs text-brand-silver max-w-xs truncate">{l.details || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
