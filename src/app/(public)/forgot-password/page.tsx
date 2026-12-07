"use client";
import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/layout/Logo";
import { CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/public/forgot-password-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json() as { success?: boolean; error?: string };
      if (!response.ok || !result.success) {
        setError(result.error || "تعذر إرسال الطلب؛ حاول لاحقًا");
        return;
      }
      setSent(true);
    } catch {
      setError("تعذر الاتصال بالخادم؛ تحقق من اتصالك وحاول مرة أخرى");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background p-4 py-12" dir="rtl">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex justify-center"><Logo /></div>
        <Card>
          {sent ? (
            <div className="text-center py-6">
              <CheckCircle2 className="h-14 w-14 mx-auto text-emerald-500 mb-3" />
              <h1 className="text-xl font-bold mb-2">تم إرسال الطلب</h1>
              <p className="text-sm text-brand-silver">
                إذا كان البريد مسجلاً، سيتواصل معك فريق الدعم قريباً لإعادة تعيين كلمة المرور.
              </p>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold mb-2">نسيت كلمة المرور؟</h1>
              <p className="text-sm text-brand-silver mb-6">أدخل بريدك الإلكتروني وسنتواصل معك</p>
              <form onSubmit={submit} className="space-y-3">
                <Input label="البريد الإلكتروني" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                {error && <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-500">{error}</p>}
                <Button type="submit" className="w-full" loading={loading}>إرسال الطلب</Button>
              </form>
            </>
          )}
          <p className="text-center text-xs text-brand-silver mt-4">
            <Link href="/login" className="text-brand-purple hover:underline">← عودة لتسجيل الدخول</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
