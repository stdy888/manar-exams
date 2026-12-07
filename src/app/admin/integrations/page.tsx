"use client";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { IconCheck, IconAlert } from "@/components/ui/Icons";

const INTEGRATIONS = [
  { name: "Supabase — قاعدة البيانات والمصادقة", status: "connected", note: "متصل عبر متغيرات البيئة (Server-side فقط)" },
  { name: "Supabase Storage — تخزين الملفات", status: "connected", note: "متاح لرفع الصور مستقبلاً" },
  { name: "Supabase Realtime — الأحداث المباشرة", status: "connected", note: "مستخدم في Toast والإشعارات" },
  { name: "البريد الإلكتروني (SMTP)", status: "not_configured", note: "غير مضاف — يمكن إضافته عند الحاجة لدعوات بريدية" },
  { name: "خدمة المراقبة والأخطاء (Sentry)", status: "not_configured", note: "اختياري — يُنصح بإضافته للإنتاج" },
  { name: "Vercel — النشر", status: "pending", note: "لم يُنشر بعد" },
];

const STATUS_TONE: Record<string, any> = {
  connected: "success", not_configured: "gray", pending: "warning", error: "danger"
};
const STATUS_LABEL: Record<string, string> = {
  connected: "متصل", not_configured: "غير مفعل", pending: "قيد الانتظار", error: "خطأ"
};

export default function IntegrationsPage() {
  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">الخدمات والتكاملات</h1>
        <p className="text-sm text-brand-silver">حالة التكاملات الخارجية</p>
      </div>

      <Card>
        <div className="space-y-2">
          {INTEGRATIONS.map((int, i) => (
            <div key={i} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border">
              <div className="flex-1">
                <p className="font-medium text-sm">{int.name}</p>
                <p className="text-xs text-brand-silver mt-0.5">{int.note}</p>
              </div>
              <Badge tone={STATUS_TONE[int.status]}>{STATUS_LABEL[int.status]}</Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card className="border-warning/30 bg-warning/5">
        <p className="text-sm text-warning">
          ⚠️ لأسباب أمنية، لا نعرض قيم المفاتيح أو كلمات المرور في الواجهة. تُدار المفاتيح عبر متغيرات البيئة على الخادم فقط.
        </p>
      </Card>
    </div>
  );
}
