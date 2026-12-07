"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LogoMark } from "@/components/layout/Logo";
import { signInWithPassword } from "@/lib/services/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.includes("@")) return setError("أدخل بريداً إلكترونياً صحيحاً");
    if (password.length < 6) return setError("كلمة المرور قصيرة");
    setLoading(true);
    const { data, error } = await signInWithPassword(email, password);
    setLoading(false);
    if (error || !data) return setError(error ?? "فشل تسجيل الدخول");

    // توجيه حسب الدور الحقيقي من القاعدة
    const dest = data.role === "platform_admin" ? "/admin/dashboard" : "/teacher/dashboard";
    router.push(dest);
    router.refresh();
  }

  return (
    <div dir="rtl" className="relative flex min-h-screen items-center justify-center overflow-hidden p-4"
      style={{ backgroundImage: "linear-gradient(135deg, #8B5CF6 0%, #A855F7 45%, #6B2F3A 100%)" }}>
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-white/15 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-black/25 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.08]"
          style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)", backgroundSize: "32px 32px" }} />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/" className="inline-flex flex-col items-center gap-3">
            <div className="rounded-2xl bg-white p-2.5 shadow-2xl shadow-black/40">
              <LogoMark size="md" />
            </div>
            <div className="text-center leading-tight text-white">
              <p className="text-lg font-bold">منار الاختبارات</p>
              <p className="text-[10px] tracking-[0.2em] text-white/70">MANAR EXAMS</p>
            </div>
          </Link>
        </div>

        <div className="rounded-3xl border border-white/10 bg-background/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold">تسجيل الدخول</h1>
            <p className="mt-1 text-sm text-brand-silver">مرحباً بعودتك — أدخل بياناتك للمتابعة</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Input label="البريد الإلكتروني" type="email" placeholder="البريد الإلكتروني"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input label="كلمة المرور" type={show ? "text" : "password"} placeholder="••••••••"
              value={password} onChange={(e) => setPassword(e.target.value)} required
              action={<button type="button" onClick={() => setShow(!show)}
                className="px-2 text-xs text-brand-silver hover:text-foreground">{show ? "إخفاء" : "إظهار"}</button>} />

            {error && <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{error}</div>}

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-brand-silver">
                <input type="checkbox" className="accent-brand-purple" /> تذكرني
              </label>
              <Link href="/forgot-password" className="text-brand-purple hover:underline">نسيت كلمة المرور؟</Link>
            </div>

            <Button type="submit" className="w-full" loading={loading}>تسجيل الدخول</Button>
          </form>

          <div className="mt-5 border-t border-border pt-4 text-center">
            <p className="text-xs text-brand-silver">
              تحتاج مساعدة؟{" "}
              <a href="mailto:support@manar.sa" className="text-brand-purple hover:underline">تواصل مع الدعم</a>
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-white/70">
          <Link href="/" className="hover:text-white">← العودة إلى الصفحة الرئيسية</Link>
        </p>
        <p className="mt-3 text-center text-[10px] text-white/50">© 2026 منار البيانات — منارة للعلم والمعرفة</p>
      </div>
    </div>
  );
}
