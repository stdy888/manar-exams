"use client";
import { useEffect, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { getTickets, updateTicketStatus, type SupportTicket } from "@/lib/services/admin-services";
import { IconHelp, IconRefresh } from "@/components/ui/Icons";

const STATUS_LABEL: Record<string, string> = {
  open: "جديد", in_progress: "قيد المعالجة", pending: "بانتظار المستخدم",
  resolved: "محلول", closed: "مغلق",
};
const STATUS_TONE: Record<string, any> = {
  open: "warning", in_progress: "brand", pending: "info", resolved: "success", closed: "gray",
};
const PRIORITY_LABEL: Record<string, string> = {
  low: "منخفضة", medium: "متوسطة", high: "عالية", critical: "حرجة",
};
const PRIORITY_TONE: Record<string, any> = {
  low: "gray", medium: "info", high: "warning", critical: "danger",
};

export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<SupportTicket | null>(null);

  async function load() {
    setLoading(true);
    setTickets(await getTickets());
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function setStatus(id: string, status: string) {
    await updateTicketStatus(id, status);
    load();
    setSelected(null);
  }

  const filtered = tickets.filter(t => filter === "all" || t.status === filter);

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">الدعم الفني</h1>
          <p className="text-sm text-brand-silver">{tickets.length} تذكرة</p>
        </div>
        <Button size="sm" variant="secondary" onClick={load} className="gap-1"><IconRefresh className="h-4 w-4" /> تحديث</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="جديدة" value={tickets.filter(t => t.status === "open").length} icon={<IconHelp />} tone="warning" />
        <StatCard label="قيد المعالجة" value={tickets.filter(t => t.status === "in_progress").length} icon={<IconHelp />} tone="brand" />
        <StatCard label="محلولة" value={tickets.filter(t => t.status === "resolved" || t.status === "closed").length} icon={<IconHelp />} tone="success" />
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          <button onClick={() => setFilter("all")} className={`px-3 py-1.5 rounded-lg text-xs ${filter === "all" ? "bg-brand-purple text-white" : "bg-surface-raised"}`}>الكل</button>
          <button onClick={() => setFilter("open")} className={`px-3 py-1.5 rounded-lg text-xs ${filter === "open" ? "bg-amber-500 text-white" : "bg-surface-raised"}`}>جديدة</button>
          <button onClick={() => setFilter("in_progress")} className={`px-3 py-1.5 rounded-lg text-xs ${filter === "in_progress" ? "bg-brand-purple text-white" : "bg-surface-raised"}`}>جارية</button>
          <button onClick={() => setFilter("resolved")} className={`px-3 py-1.5 rounded-lg text-xs ${filter === "resolved" ? "bg-emerald-500 text-white" : "bg-surface-raised"}`}>محلولة</button>
        </div>

        {loading ? <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        : filtered.length === 0 ? (
          <div className="text-center py-16">
            <IconHelp className="h-12 w-12 mx-auto text-brand-silver opacity-30 mb-3" />
            <p className="text-sm text-brand-silver">لا توجد تذاكر في هذه الفئة</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(t => (
              <div key={t.id} className="rounded-lg border border-border p-3 hover:bg-surface-raised/50 transition cursor-pointer" onClick={() => setSelected(t)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{t.subject}</p>
                    <p className="text-xs text-brand-silver mt-1 line-clamp-1">{t.description}</p>
                    <p className="text-xs text-brand-silver mt-1">{new Date(t.created_at).toLocaleString("ar")}</p>
                  </div>
                  <div className="flex flex-col gap-1 items-end shrink-0">
                    <Badge tone={STATUS_TONE[t.status]}>{STATUS_LABEL[t.status]}</Badge>
                    <Badge tone={PRIORITY_TONE[t.priority]}>{PRIORITY_LABEL[t.priority]}</Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.subject || ""} size="lg"
        footer={
          selected && (
            <div className="flex flex-wrap gap-2 w-full justify-end">
              {selected.status !== "in_progress" && <Button size="sm" variant="secondary" onClick={() => setStatus(selected.id, "in_progress")}>معالجة</Button>}
              {selected.status !== "resolved" && <Button size="sm" onClick={() => setStatus(selected.id, "resolved")}>حل</Button>}
              {selected.status !== "closed" && <Button size="sm" variant="danger" onClick={() => setStatus(selected.id, "closed")}>إغلاق</Button>}
            </div>
          )
        }>
        {selected && (
          <div className="space-y-3 text-sm">
            <div className="flex gap-2">
              <Badge tone={STATUS_TONE[selected.status]}>{STATUS_LABEL[selected.status]}</Badge>
              <Badge tone={PRIORITY_TONE[selected.priority]}>{PRIORITY_LABEL[selected.priority]}</Badge>
              <Badge tone="gray">{selected.category}</Badge>
            </div>
            <div className="rounded-lg bg-surface-raised p-3">
              <p className="text-xs text-brand-silver mb-1">الوصف:</p>
              <p className="whitespace-pre-wrap">{selected.description}</p>
            </div>
            <p className="text-xs text-brand-silver">أُنشئت: {new Date(selected.created_at).toLocaleString("ar")}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
