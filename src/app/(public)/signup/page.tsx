"use client";
import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/layout/Logo";
import { CheckCircle2, MessageCircle, Phone, Send } from "lucide-react";

export default function SignupPage() {
  const [form, setForm] = useState({ full_name: "", email: "", phone: "" });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    const fullName = form.full_name.trim();
    const email = form.email.trim();
    const phone = form.phone.replace(/[\s()-]/g, "");
    if (fullName.length < 2) return setError("الاسم مطلوب");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("أدخل بريدًا إلكترونيًا صالحًا");
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) return setError("أدخل رقم واتساب بالصيغة الدولية، مثل ‎+967…");

    setLoading(true);
    try {
      const response = await fetch("/api/public/account-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, phone }),
      });
      const result = await response.json() as { success?: boolean; error?: string; warning?: string };
      if (!response.ok || !result.success) {
        setError(result.error || "تعذر إرسال الطلب؛ حاول مرة أخرى لاحقًا");
        return;
      }
      if (result.warning) setError(result.warning);
      setDone(true);
    } catch {
      setError("تعذر الاتصال بالخادم؛ تحقق من اتصالك وحاول مرة أخرى");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4" dir="rtl">
        <Card className="max-w-md py-10 text-center">
          <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-emerald-500" />
          <h1 className="mb-2 text-2xl font-bold">تم استلام طلب إنشاء حسابك</h1>
          <p className="mb-3 text-sm text-brand-silver">
            تم استلام طلب إنشاء حسابك بنجاح، وطلبك الآن قيد المراجعة. سيتم التواصل معك عبر رقم الواتساب الذي أدخلته لإبلاغك بنتيجة الطلب وتزويدك ببيانات الدخول عند الموافقة. ويمكنك التواصل معنا هاتفيًا للاستفسار.
          </p>
          {error && <p role="status" className="mb-4 text-xs text-amber-600">{error}</p>}
          <p className="mb-6 text-xs text-brand-silver">البريد المسجل: {form.email}</p>
          <div className="space-y-2">
            <a href="https://wa.me/967782136260" target="_blank" rel="noopener noreferrer" className="block">
              <Button variant="success" className="w-full gap-2"><MessageCircle className="h-4 w-4" /> واتساب</Button>
            </a>
            <a href="tel:+967782136260" className="block">
              <Button variant="secondary" className="w-full gap-2"><Phone className="h-4 w-4" /> اتصال</Button>
            </a>
            <a href="https://t.me/mooo00od" target="_blank" rel="noopener noreferrer" className="block">
              <Button variant="secondary" className="w-full gap-2"><Send className="h-4 w-4" /> تيليجرام</Button>
            </a>
          </div>
          <Link href="/login" className="mt-6 block text-sm text-brand-purple hover:underline">← تسجيل الدخول</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 py-8" dir="rtl">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex justify-center"><Logo /></div>
        <Card>
          <h1 className="mb-2 text-2xl font-bold">طلب إنشاء حساب مدرس</h1>
          <p className="mb-6 text-sm text-brand-silver">
            أرسل بياناتك للمراجعة؛ لن يُنشأ حساب نشط إلا بعد موافقة الإدارة. يُستخدم البريد الإلكتروني لتسجيل الدخول.
          </p>
          <form onSubmit={submit} className="space-y-3">
            <Input label="الاسم الكامل *" value={form.full_name}
              onChange={(event) => setForm({ ...form, full_name: event.target.value })} required maxLength={120} />
            <Input label="البريد الإلكتروني *" type="email" value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })} required maxLength={254} />
            <Input label="رقم واتساب *" value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+967..." required />
            {error && <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-500">{error}</p>}
            <Button type="submit" className="w-full" loading={loading}>إرسال الطلب</Button>
          </form>
          <p className="mt-4 text-center text-xs text-brand-silver">
            لديك حساب؟ <Link href="/login" className="text-brand-purple hover:underline">تسجيل الدخول</Link>
          </p>
        </Card>
        <div className="space-y-2 text-center text-xs text-brand-silver">
          <p>أو تواصل مباشرة:</p>
          <div className="flex justify-center gap-3">
            <a href="https://wa.me/967782136260" target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:underline">واتساب</a>
            <a href="tel:+967782136260" className="text-brand-purple hover:underline">+967782136260</a>
            <a href="https://t.me/mooo00od" target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline">تيليجرام</a>
          </div>
        </div>
      </div>
    </div>
  );
}
