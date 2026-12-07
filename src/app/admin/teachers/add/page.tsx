"use client";
import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { IconArrowLeft, IconCheckCircle } from "@/components/ui/Icons";

export default function AddTeacherPage() {
  const [form, setForm] = useState({ full_name: "", email: "", password: "", expires_at: "" });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<any>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setSuccess(null);
    if (form.full_name.trim().length < 2) return setError("الاسم مطلوب");
    if (!form.email.includes("@")) return setError("بريد غير صالح");
    if (form.password.length < 6) return setError("كلمة المرور 6 أحرف على الأقل");

    setLoading(true);
    const res = await fetch("/api/admin/teachers/create", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return setError(data.error);
    setSuccess(data.user);
  }

  if (success) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="text-center py-12">
          <IconCheckCircle className="mx-auto h-12 w-12 text-emerald-500 mb-4" />
          <h1 className="text-2xl font-bold">تم إنشاء الحساب</h1>
          <p className="text-sm text-brand-silver mt-1">يمكن للمدرس الآن تسجيل الدخول</p>
          <div className="mt-6 rounded-xl bg-surface-raised p-4 text-right text-sm space-y-2">
            <p><b>الاسم:</b> {success.full_name}</p>
            <p><b>البريد:</b> {success.email}</p>
          </div>
          <div className="mt-6 flex justify-center gap-2">
            <Button onClick={() => setSuccess(null)}>إضافة آخر</Button>
            <Link href="/admin/teachers"><Button variant="secondary">قائمة المدرسين</Button></Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/admin/teachers" className="text-brand-silver hover:text-foreground"><IconArrowLeft /></Link>
        <div><h1 className="text-2xl font-bold">إضافة مدرس</h1><p className="text-sm text-brand-silver">إنشاء حساب كامل للمدرس.</p></div>
      </div>

      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Input label="الاسم الكامل *" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required />
          <Input label="البريد الإلكتروني *" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          <Input label="كلمة المرور *" type={show ? "text" : "password"} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required
            action={<button type="button" onClick={() => setShow(!show)} className="px-2 text-xs text-brand-silver">{show ? "إخفاء" : "إظهار"}</button>} />
          
          <div>
            <label className="text-sm font-medium mb-1.5 block">تاريخ انتهاء الحساب (اختياري)</label>
            <input type="date" className="h-11 w-full rounded-xl border border-border bg-surface-raised px-4 text-sm text-foreground focus:border-brand-purple"
              value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })} />
            <p className="text-xs text-brand-silver mt-1">اتركه فارغاً لصلاحية مفتوحة.</p>
          </div>

          {error && <div className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>}
          <Button type="submit" className="w-full" loading={loading}>إنشاء الحساب</Button>
        </form>
      </Card>
    </div>
  );
}
