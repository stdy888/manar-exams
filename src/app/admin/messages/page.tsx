"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { sendMessage, getTeacherRecipients, getSentMessages } from "@/lib/services/messages";
import { IconSearch } from "@/components/ui/Icons";
import { useToast } from "@/components/providers/ToastProvider";
export default function AdminMessagesPage() {
  const { show } = useToast();
  const [mode, setMode] = useState<"all_teachers" | "specific">("all_teachers");
  const [selected, setSelected] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [profiles, setProfiles] = useState<{ id: string; full_name: string | null }[]>([]);
  const [sent, setSent] = useState<any[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const [p, s] = await Promise.all([getTeacherRecipients(), getSentMessages()]);
      setProfiles(p.data ?? []);
      setSent(s);
    })();
  }, []);

  async function submit() {
    setError("");
    if (title.trim().length < 2) return setError("العنوان مطلوب");
    if (!message.trim()) return setError("نص الرسالة مطلوب");

    let recipients: string[] = [];
    if (mode === "all_teachers") recipients = profiles.map((profile) => profile.id);
    else recipients = selected;

    if (!recipients.length) return setError("اختر مستلماً واحداً على الأقل");

    setSending(true);
    const res = await sendMessage({ recipientIds: recipients, title, message, category: "admin_message" });
    setSending(false);

    if (!res.success) return setError(res.error || "فشل الإرسال");
    show({ title: "تم إرسال الرسالة", message: `إلى ${recipients.length} مستلم`, kind: "success" });
    setTitle(""); setMessage(""); setSelected([]);
    const fresh = await getSentMessages();
    setSent(fresh);
  }

  const filteredProfiles = profiles.filter(p => (p.full_name || "").includes(q));

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">الرسائل والبث</h1>
        <p className="text-sm text-brand-silver">إرسال رسائل وإشعارات للمدرسين فوراً</p>
      </div>

      <Card>
        <h2 className="mb-4 font-semibold">رسالة جديدة</h2>

        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium mb-2 block">المستلمون</label>
            <div className="flex gap-2 mb-3">
              <button onClick={() => { setMode("all_teachers"); setSelected([]); }}
                className={`flex-1 rounded-xl border p-3 text-sm ${mode === "all_teachers" ? "border-brand-purple bg-brand-purple/10 text-brand-purple" : "border-border"}`}>
                جميع المدرسين ({profiles.length})
              </button>
              <button onClick={() => setMode("specific")}
                className={`flex-1 rounded-xl border p-3 text-sm ${mode === "specific" ? "border-brand-purple bg-brand-purple/10 text-brand-purple" : "border-border"}`}>
                مدرسون محددون
              </button>
            </div>

            {mode === "specific" && (
              <>
                <div className="relative mb-2">
                  <IconSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver h-4 w-4" />
                  <Input placeholder="ابحث..." value={q} onChange={e => setQ(e.target.value)} className="pr-10" />
                </div>
                <div className="max-h-48 overflow-y-auto rounded-xl border border-border divide-y divide-border">
                  {filteredProfiles.length === 0 ? (
                    <p className="p-4 text-center text-sm text-brand-silver">لا يوجد مدرسون</p>
                  ) : filteredProfiles.map(p => {
                    const isSel = selected.includes(p.id);
                    return (
                      <label key={p.id} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-surface-raised">
                        <input type="checkbox" checked={isSel} onChange={() => {
                          setSelected(isSel ? selected.filter(x => x !== p.id) : [...selected, p.id]);
                        }} className="accent-brand-purple" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{p.full_name || "بدون اسم"}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <Input label="العنوان *" value={title} onChange={e => setTitle(e.target.value)} placeholder="مثال: تحديث مهم للمنصة" />
          <div>
            <label className="text-sm font-medium mb-1 block">الرسالة *</label>
            <textarea className="min-h-24 w-full rounded-xl border border-border bg-surface-raised p-3 text-sm" rows={4}
              value={message} onChange={e => setMessage(e.target.value)} placeholder="نص الرسالة..." />
          </div>

          {error && <div className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>}

          <Button onClick={submit} loading={sending} className="w-full">إرسال</Button>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-semibold">الرسائل المُرسلة</h2>
        {sent.length === 0 ? (
          <p className="text-sm text-brand-silver text-center py-6">لم ترسل أي رسائل بعد.</p>
        ) : (
          <div className="space-y-2">
            {sent.map(s => (
              <div key={s.id} className="rounded-lg border border-border p-3">
                <p className="font-medium text-sm">{s.title}</p>
                <p className="text-xs text-brand-silver mt-1">{s.message}</p>
                <p className="text-xs text-brand-silver mt-1">{new Date(s.created_at).toLocaleString("ar")}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
