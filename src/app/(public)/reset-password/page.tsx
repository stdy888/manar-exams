"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/layout/Logo";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 12) return setError("يجب أن تتكون كلمة المرور من 12 حرفًا على الأقل");
    if (password !== confirmPassword) return setError("كلمتا المرور غير متطابقتين");

    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) return setError("تعذر تحديث كلمة المرور؛ تحقق من صلاحية الرابط وحاول مرة أخرى");

    await supabase.auth.signOut();
    router.replace("/login?password_updated=1");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-background p-4 py-12" dir="rtl">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex justify-center"><Logo /></div>
        <Card>
          <h1 className="mb-2 text-2xl font-bold">تعيين كلمة مرور جديدة</h1>
          <p className="mb-6 text-sm text-brand-silver">اختر كلمة مرور قوية لإكمال إعداد حسابك.</p>
          <form onSubmit={submit} className="space-y-3">
            <Input label="كلمة المرور الجديدة" type="password" autoComplete="new-password" value={password}
              onChange={(event) => setPassword(event.target.value)} required minLength={12} />
            <Input label="تأكيد كلمة المرور" type="password" autoComplete="new-password" value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)} required minLength={12} />
            {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-500">{error}</p>}
            <Button type="submit" className="w-full" loading={loading}>حفظ كلمة المرور</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
