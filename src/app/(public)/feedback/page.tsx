"use client";
import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/layout/Logo";
import { CheckCircle2, Star, MessageSquare, Bug, Lightbulb, HelpCircle } from "lucide-react";

const CATEGORIES = [
  { key: "bug", label: "خطأ تقني", icon: Bug },
  { key: "feature", label: "اقتراح ميزة", icon: Lightbulb },
  { key: "question", label: "استفسار", icon: HelpCircle },
  { key: "general", label: "ملاحظة عامة", icon: MessageSquare },
];

export default function FeedbackPage() {
  const [form, setForm] = useState({ name: "", email: "", category: "general", rating: 0, message: "" });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.message.trim().length < 3) return setError("اكتب ملاحظتك أولاً");
    setSending(true); setError("");

    const res = await fetch("/api/public/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, page_url: window.location.href }),
    });
    const data = await res.json();
    setSending(false);
    if (!res.ok) return setError(data.error || "فشل الإرسال");
    setDone(true);
  }

  if (done) {
    return (
      <div className="min-h-screen bg-background p-4 py-12" dir="rtl">
        <div className="mx-auto max-w-md">
          <Card className="text-center py-10">
            <CheckCircle2 className="h-16 w-16 mx-auto text-emerald-500 mb-4" />
            <h1 className="text-2xl font-bold mb-2">شكراً لك!</h1>
            <p className="text-sm text-brand-silver mb-6">
              وصلتنا ملاحظتك وسنراجعها قريباً. رأيك يساعدنا على تطوير المنصة.
            </p>
            <div className="space-y-2">
              <Link href="/"><Button className="w-full">العودة للرئيسية</Button></Link>
              <Button variant="secondary" className="w-full" onClick={() => { setDone(false); setForm({ name: "", email: "", category: "general", rating: 0, message: "" }); }}>
                إرسال ملاحظة أخرى
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 py-8" dir="rtl">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="flex justify-center"><Logo /></div>

        <Card>
          <h1 className="text-2xl font-bold mb-2">رأيك يهمنا</h1>
          <p className="text-sm text-brand-silver mb-6">شاركنا ملاحظاتك، اقتراحاتك، أو أي مشكلة واجهتها</p>

          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="الاسم (اختياري)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="اسمك" />
              <Input label="البريد (اختياري)" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="your@email.com" />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">نوع الملاحظة</label>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((c) => {
                  const Icon = c.icon;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setForm({ ...form, category: c.key })}
                      className={`flex items-center gap-2 rounded-lg border p-2.5 text-xs transition ${form.category === c.key ? "border-brand-purple bg-brand-purple/10 text-brand-purple" : "border-border hover:bg-surface-raised"}`}
                    >
                      <Icon className="h-4 w-4" />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">تقييمك للمنصة (اختياري)</label>
              <div className="flex gap-1" dir="ltr">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setForm({ ...form, rating: n })}
                    className="p-1 transition hover:scale-110"
                  >
                    <Star className={`h-7 w-7 ${n <= form.rating ? "fill-amber-400 text-amber-400" : "text-border"}`} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">ملاحظتك *</label>
              <textarea
                className="min-h-32 w-full rounded-xl border border-border bg-surface-raised p-3 text-sm focus:border-brand-purple focus:outline-none"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="اكتب هنا..."
                required
              />
            </div>

            {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-500">{error}</p>}

            <Button type="submit" className="w-full" loading={sending}>إرسال الملاحظة</Button>
          </form>

          <p className="text-center text-xs text-brand-silver mt-4">
            <Link href="/" className="hover:text-brand-purple">← العودة للرئيسية</Link>
          </p>
        </Card>

        <div className="text-center text-xs text-brand-silver">
          أو تواصل مباشرة:
          <div className="flex justify-center gap-3 mt-2">
            <a href="https://wa.me/967782136260" target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:underline">واتساب</a>
            <a href="tel:+967782136260" className="text-brand-purple hover:underline">اتصال</a>
            <a href="https://t.me/mooo00od" target="_blank" rel="noopener noreferrer" className="text-sky-500 hover:underline">تيليجرام</a>
          </div>
        </div>
      </div>
    </div>
  );
}
