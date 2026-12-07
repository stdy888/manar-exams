"use client";
import { useEffect, useState } from "react";
import { Card, StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { Star, MessageSquare, Bug, Lightbulb, HelpCircle, RefreshCw } from "lucide-react";

const CATEGORY_LABELS: Record<string, string> = {
  bug: "خطأ تقني",
  feature: "اقتراح",
  question: "استفسار",
  general: "عام",
};

export default function AdminFeedbackPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  async function load() {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase.from("feedback").select("*").order("created_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function resolve(id: string) {
    const supabase = createClient();
    await supabase.from("feedback").update({ resolved: true }).eq("id", id);
    load();
  }

  const filtered = items.filter((i) => filter === "all" || i.category === filter || (filter === "unresolved" && !i.resolved));

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">ملاحظات المستخدمين</h1>
          <p className="text-sm text-brand-silver">{items.length} ملاحظة</p>
        </div>
        <Button size="sm" variant="secondary" onClick={load} loading={loading}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="الكل" value={items.length} icon={<MessageSquare />} />
        <StatCard label="غير معالجة" value={items.filter((i) => !i.resolved).length} icon={<MessageSquare />} tone="warning" />
        <StatCard label="أخطاء تقنية" value={items.filter((i) => i.category === "bug").length} icon={<Bug />} tone="danger" />
        <StatCard label="اقتراحات" value={items.filter((i) => i.category === "feature").length} icon={<Lightbulb />} tone="brand" />
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap gap-2">
          {[
            { k: "all", l: "الكل" },
            { k: "unresolved", l: "غير معالجة" },
            { k: "bug", l: "أخطاء" },
            { k: "feature", l: "اقتراحات" },
            { k: "question", l: "استفسارات" },
            { k: "general", l: "عام" },
          ].map((f) => (
            <button
              key={f.k}
              onClick={() => setFilter(f.k)}
              className={`rounded-lg px-3 py-1.5 text-xs transition ${filter === f.k ? "bg-brand-purple text-white" : "bg-surface-raised"}`}
            >
              {f.l}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-sm text-brand-silver py-8">لا توجد ملاحظات بعد</p>
        ) : (
          <div className="space-y-2">
            {filtered.map((item) => (
              <div key={item.id} className={`rounded-lg border p-3 ${item.resolved ? "border-border bg-surface-raised/30 opacity-70" : "border-border"}`}>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge tone={item.category === "bug" ? "danger" : item.category === "feature" ? "brand" : "info"}>
                        {CATEGORY_LABELS[item.category] || item.category}
                      </Badge>
                      {item.resolved && <Badge tone="success">تم الحل</Badge>}
                      {item.rating > 0 && (
                        <div className="flex items-center gap-0.5" dir="ltr">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} className={`h-3 w-3 ${n <= item.rating ? "fill-amber-400 text-amber-400" : "text-border"}`} />
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-sm mt-1 whitespace-pre-wrap">{item.message}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-brand-silver">
                      {item.name && <span>👤 {item.name}</span>}
                      {item.email && <span>📧 {item.email}</span>}
                      <span>📅 {new Date(item.created_at).toLocaleString("ar")}</span>
                    </div>
                  </div>
                  {!item.resolved && <Button size="sm" variant="secondary" onClick={() => resolve(item.id)}>تم الحل</Button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
