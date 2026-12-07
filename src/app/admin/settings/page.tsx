"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getSettings, saveSetting } from "@/lib/services/admin-services";
import { getCurrentProfile } from "@/lib/services/auth";
import { updateOwnProfile } from "@/lib/services/profiles";
import { IconSettings, IconShield, IconExam, IconBell, IconCheck, IconRefresh } from "@/components/ui/Icons";

const TABS = [
  { k: "profile", l: "الملف الشخصي", icon: <IconSettings /> },
  { k: "general", l: "الإعدادات العامة", icon: <IconSettings /> },
  { k: "security", l: "الأمان", icon: <IconShield /> },
  { k: "exams", l: "الاختبارات", icon: <IconExam /> },
  { k: "notifications", l: "الإشعارات", icon: <IconBell /> },
];

export default function AdminSettingsPage() {
  const [tab, setTab] = useState("profile");
  const [name, setName] = useState("");
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const p = await getCurrentProfile();
      if (p.data) setName(p.data.full_name || "");
      setSettings(await getSettings());
    })();
  }, []);

  async function saveProfile() {
    setSaving(true);
    await updateOwnProfile(name.trim());
    setSaving(false);
    setMsg("✓ تم حفظ الملف الشخصي");
    setTimeout(() => setMsg(""), 3000);
  }

  async function saveSetting(key: string, value: any) {
    setSaving(true);
    await saveSetting(key, value);
    setSettings({ ...settings, [key]: value });
    setSaving(false);
    setMsg("✓ تم حفظ الإعداد");
    setTimeout(() => setMsg(""), 3000);
  }

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">الإعدادات</h1>
        <p className="text-sm text-brand-silver">إعدادات المنصة والأمان</p>
      </div>

      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-surface-raised">
        {TABS.map(t => (
          <button key={t.k} onClick={() => setTab(t.k)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition ${tab === t.k ? "bg-brand-purple text-white" : "text-brand-silver hover:text-foreground"}`}>
            {t.icon} {t.l}
          </button>
        ))}
      </div>

      {msg && <div className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500">{msg}</div>}

      {tab === "profile" && (
        <Card className="max-w-lg">
          <h2 className="font-semibold mb-3">الملف الشخصي</h2>
          <div className="space-y-3">
            <Input label="الاسم الكامل" value={name} onChange={e => setName(e.target.value)} />
            <Button onClick={saveProfile} loading={saving}>حفظ</Button>
          </div>
        </Card>
      )}

      {tab === "general" && (
        <Card>
          <h2 className="font-semibold mb-3">الإعدادات العامة</h2>
          <div className="space-y-3 max-w-md">
            <Input label="اسم المنصة" defaultValue={settings.platform_name?.value || "منار الاختبارات"}
              onBlur={e => saveSetting("platform_name", { value: e.target.value })} />
            <Input label="البريد الرسمي" defaultValue={settings.contact_email?.value || "support@manar.sa"}
              onBlur={e => saveSetting("contact_email", { value: e.target.value })} />
            <div>
              <label className="text-sm font-medium mb-1 block">المنطقة الزمنية</label>
              <select className="h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm"
                defaultValue={settings.timezone?.value || "Asia/Riyadh"}
                onChange={e => saveSetting("timezone", { value: e.target.value })}>
                <option value="Asia/Riyadh">الرياض (GMT+3)</option>
                <option value="Asia/Aden">عدن (GMT+3)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
          </div>
        </Card>
      )}

      {tab === "security" && (
        <Card>
          <h2 className="font-semibold mb-3 flex items-center gap-2"><IconShield className="h-4 w-4" /> الأمان</h2>
          <div className="space-y-3 max-w-md">
            <div className="rounded-lg bg-surface-raised p-3 text-sm">
              <p className="font-medium">المصادقة متعددة العوامل (MFA)</p>
              <p className="text-xs text-brand-silver mt-1">تُدار عبر Supabase Dashboard → Authentication → Providers → MFA. غير مكتملة تلقائياً من هنا.</p>
            </div>
            <div className="rounded-lg bg-surface-raised p-3 text-sm">
              <p className="font-medium">حد محاولات الدخول</p>
              <p className="text-xs text-brand-silver mt-1">تُدار عبر Supabase Auth Rate Limits</p>
            </div>
            <div className="rounded-lg bg-surface-raised p-3 text-sm">
              <p className="font-medium">انتهاء الجلسات</p>
              <p className="text-xs text-brand-silver mt-1">تُدار عبر Supabase Auth Session Settings</p>
            </div>
            <div className="rounded-lg bg-warning/10 border border-warning/30 p-3 text-xs text-warning">
              ⚠️ هذه الإعدادات الحساسة تُدار مباشرة من Supabase Dashboard — لا يمكن تغييرها من الواجهة لضمان الأمان.
            </div>
          </div>
        </Card>
      )}

      {tab === "exams" && (
        <Card>
          <h2 className="font-semibold mb-3">إعدادات الاختبارات الافتراضية</h2>
          <div className="space-y-3 max-w-md">
            <Input label="المدة الافتراضية (دقائق)" type="number" defaultValue={settings.default_duration?.value || 30}
              onBlur={e => saveSetting("default_duration", { value: Number(e.target.value) })} />
            <Input label="المحاولات الافتراضية" type="number" defaultValue={settings.default_attempts?.value || 1}
              onBlur={e => saveSetting("default_attempts", { value: Number(e.target.value) })} />
            <Input label="درجة النجاح الافتراضية" type="number" defaultValue={settings.default_passing?.value || 60}
              onBlur={e => saveSetting("default_passing", { value: Number(e.target.value) })} />
          </div>
        </Card>
      )}

      {tab === "notifications" && (
        <Card>
          <h2 className="font-semibold mb-3">إعدادات الإشعارات</h2>
          <div className="space-y-2 max-w-md">
            {[
              { k: "notify_new_teacher", l: "إشعار عند تسجيل مدرس جديد" },
              { k: "notify_security", l: "إشعارات أمنية" },
              { k: "notify_tickets", l: "إشعارات تذاكر الدعم" },
            ].map(({ k, l }) => (
              <label key={k} className="flex items-center justify-between rounded-lg bg-surface-raised p-3 text-sm cursor-pointer">
                <span>{l}</span>
                <input type="checkbox" className="accent-brand-purple"
                  defaultChecked={settings[k]?.value !== false}
                  onChange={e => saveSetting(k, { value: e.target.checked })} />
              </label>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
