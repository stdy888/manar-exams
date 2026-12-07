"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getCurrentProfile } from "@/lib/services/auth";
import { updateOwnProfile } from "@/lib/services/profiles";
import { BackButton } from "@/components/layout/BackButton";
import { Mail, Shield, CheckCircle2 } from "lucide-react";

export default function AdminProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await getCurrentProfile();
      if (data) { setProfile(data); setName(data.full_name || ""); }
    })();
  }, []);

  async function save() {
    setSaving(true);
    await updateOwnProfile(name.trim());
    setSaving(false);
    setMsg("تم حفظ التغييرات");
    setTimeout(() => setMsg(""), 3000);
  }

  if (!profile) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <BackButton href="/admin/dashboard" />
        <h1 className="text-2xl font-bold">الملف الشخصي</h1>
      </div>

      <Card>
        <div className="flex items-center gap-4 mb-6">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-purple text-xl font-bold text-white">
            {(profile.full_name || "؟")[0]}
          </div>
          <div>
            <p className="text-lg font-bold">{profile.full_name || "بدون اسم"}</p>
            <p className="text-sm text-brand-silver flex items-center gap-1"><Mail className="h-3 w-3" /> {profile.email || "—"}</p>
            <p className="text-xs text-brand-silver flex items-center gap-1 mt-1"><Shield className="h-3 w-3" /> مالك المنصة</p>
          </div>
        </div>

        <div className="space-y-3">
          <Input label="الاسم الكامل" value={name} onChange={e => setName(e.target.value)} />
          {msg && <p className="flex items-center gap-1 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500"><CheckCircle2 className="h-4 w-4" /> {msg}</p>}
          <Button onClick={save} loading={saving}>حفظ التغييرات</Button>
        </div>
      </Card>
    </div>
  );
}
