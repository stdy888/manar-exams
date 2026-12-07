"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ensureShareToken, regenerateShareToken, buildShareUrl, generateAccessCode } from "@/lib/services/share-links";
import { createClient } from "@/lib/supabase/client";

export function ShareButton({ examId, accessMode }: { examId: string; accessMode: string }) {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState("");

  async function load() {
    setOpen(true);
    setLoading(true);
    const t = await ensureShareToken(examId);
    setToken(t);
    setLoading(false);
  }

  async function regenerate() {
    if (!confirm("سيتم إنشاء رابط جديد وإلغاء الرابط الحالي. متابعة؟")) return;
    setLoading(true);
    const t = await regenerateShareToken(examId);
    setToken(t);
    setLoading(false);
  }

  async function generateCode() {
    if (!confirm("سيتم توليد رمز دخول جديد. متابعة؟")) return;
    const newCode = generateAccessCode();
    const res = await fetch(`/api/teacher/exam/${examId}/access-code`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: newCode }),
    });
    if (res.ok) {
      setCode(newCode);
      await createClient().from("exams").update({ access_mode: "code" }).eq("id", examId);
      alert(`رمز الدخول الجديد: ${newCode}\nاحفظه وأرسله للطلاب`);
    }
  }

  const url = token ? buildShareUrl(examId, token) : "";

  function copy() {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <Button variant="outline" onClick={load}>مشاركة الرابط الآمن</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="رابط المشاركة الآمن" size="lg"
        footer={<Button variant="secondary" onClick={() => setOpen(false)}>إغلاق</Button>}>
        {loading ? (
          <div className="flex justify-center py-8"><div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">الرابط</label>
              <div className="flex gap-2">
                <input readOnly value={url} className="flex-1 h-11 rounded-xl border border-border bg-surface-raised px-3 text-xs font-mono" dir="ltr" />
                <Button onClick={copy} variant={copied ? "success" : "primary"} size="md">{copied ? "✓ نُسخ" : "نسخ"}</Button>
              </div>
              <p className="text-xs text-brand-silver mt-1">يحتوي على توكن آمن يمنع الوصول من روابط عشوائية.</p>
            </div>

            {accessMode === "code" && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3">
                <p className="text-sm text-amber-500">رمز الدخول مطلوب لهذا الاختبار.</p>
                {code && <p className="font-mono text-2xl font-bold text-amber-500 mt-2">{code}</p>}
                <Button size="sm" variant="secondary" className="mt-2" onClick={generateCode}>توليد/تغيير الرمز</Button>
              </div>
            )}

            <div className="rounded-xl bg-surface-raised p-3 text-xs text-brand-silver space-y-1">
              <p>✓ الرابط فريد ولا يمكن تخمينه</p>
              <p>✓ يمكنك إلغاؤه في أي وقت</p>
              <p>✓ يمنع تسريب البيانات</p>
            </div>

            <Button variant="danger" size="sm" onClick={regenerate} className="w-full">إلغاء الرابط وإنشاء جديد</Button>
          </div>
        )}
      </Modal>
    </>
  );
}
