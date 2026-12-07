"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getCurrentProfile } from "@/lib/services/auth";
import { updateOwnProfile } from "@/lib/services/profiles";
import { IconUserCheck, IconShield } from "@/components/ui/Icons";

export default function TeacherSettingsPage() {
  const [name, setName] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await getCurrentProfile();
      if (data) {
        setName(data.full_name || "");
        setExpiresAt((data as any).expires_at || null);
      }
    })();
  }, []);

  async function save() {
    setSaving(true);
    await updateOwnProfile(name.trim());
    setSaving(false);
    setMsg("تم حفظ التغييرات بنجاح");
    setTimeout(() => setMsg(""), 3000);
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">إعدادات الحساب</h1>
        <p className="text-sm text-brand-silver">إدارة بياناتك الشخصية وتفاصيل الحساب.</p>
      </div>

      <Card>
        <h2 className="mb-4 text-lg font-semibold flex items-center gap-2"><IconUserCheck /> الملف الشخصي</h2>
        <div className="space-y-4">
          <Input label="الاسم الكامل" value={name} onChange={e => setName(e.target.value)} />
          <div className="rounded-lg bg-surface-raised p-3 text-sm flex justify-between">
            <span className="text-brand-silver">تاريخ انتهاء الصلاحية:</span>
            <span className="font-medium text-amber-500">{expiresAt ? new Date(expiresAt).toLocaleDateString("ar") : "غير محدد (صلاحية مفتوحة)"}</span>
          </div>
          {msg && <p className="text-sm text-success">{msg}</p>}
          <Button onClick={save} loading={saving}>حفظ التغييرات</Button>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold flex items-center gap-2"><IconShield /> الأمان</h2>
        <p className="text-sm text-brand-silver mb-4">لتغيير كلمة المرور، يرجى التواصل مع إدارة المنصة.</p>
        <Button variant="secondary">طلب تغيير كلمة المرور</Button>
      </Card>
    </div>
  );
}
