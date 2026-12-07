"use client";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

const PERMISSIONS = [
  { op: "إنشاء حساب مدرس", owner: true, teacher: false, student: false },
  { op: "إيقاف حساب مدرس", owner: true, teacher: false, student: false },
  { op: "إدارة صلاحيات الأدوار", owner: true, teacher: false, student: false },
  { op: "مراجعة سجل التدقيق", owner: true, teacher: false, student: false },
  { op: "مراجعة الحالة التقنية", owner: true, teacher: false, student: false },
  { op: "إنشاء اختبار", owner: false, teacher: true, student: false },
  { op: "إدارة اختبارات المعلم نفسه", owner: false, teacher: true, student: false },
  { op: "عرض اختبارات معلم آخر", owner: false, teacher: false, student: false },
  { op: "مراقبة اختبار المعلم", owner: false, teacher: true, student: false },
  { op: "أداء اختبار", owner: false, teacher: false, student: true },
  { op: "عرض نتائج طلاب المعلم", owner: false, teacher: true, student: false },
  { op: "عرض نتيجته الخاصة", owner: false, teacher: false, student: true },
  { op: "عرض نتائج طالب آخر", owner: false, teacher: false, student: false },
];

export default function RolesPage() {
  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">الأدوار والصلاحيات</h1>
        <p className="text-sm text-brand-silver">مصفوفة الصلاحيات المعتمدة</p>
      </div>

      <Card className="border-info/30 bg-info/5">
        <p className="text-sm text-info">
          ℹ️ الأدوار الحالية: <code>platform_admin</code> (مالك)، <code>teacher</code> (مدرس). الصلاحيات مطبقة على مستوى قاعدة البيانات (RLS) وAPI Routes.
        </p>
      </Card>

      <Card>
        <h2 className="font-semibold mb-4">مصفوفة العمليات</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-raised">
              <tr>
                <th className="text-right p-3 font-medium text-xs">العملية</th>
                <th className="text-center p-3 font-medium text-xs">مالك</th>
                <th className="text-center p-3 font-medium text-xs">مدرس</th>
                <th className="text-center p-3 font-medium text-xs">طالب</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {PERMISSIONS.map((p, i) => (
                <tr key={i} className="hover:bg-surface-raised/50">
                  <td className="p-3 text-sm">{p.op}</td>
                  <td className="p-3 text-center">{p.owner ? <Badge tone="success">✓</Badge> : <Badge tone="gray">✗</Badge>}</td>
                  <td className="p-3 text-center">{p.teacher ? <Badge tone="success">✓</Badge> : <Badge tone="gray">✗</Badge>}</td>
                  <td className="p-3 text-center">{p.student ? <Badge tone="success">✓</Badge> : <Badge tone="gray">✗</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold mb-3">الأدوار في قاعدة البيانات</h2>
        <div className="space-y-2 text-sm">
          <div className="rounded-lg bg-surface-raised p-3">
            <p className="font-medium">platform_admin — مالك المنصة</p>
            <p className="text-xs text-brand-silver mt-1">صلاحيات كاملة على إدارة الحسابات والإعدادات، بدون وصول تلقائي لمحتوى اختبارات المدرسين (وفق عزل RLS)</p>
          </div>
          <div className="rounded-lg bg-surface-raised p-3">
            <p className="font-medium">teacher — مدرس</p>
            <p className="text-xs text-brand-silver mt-1">يدير اختباراته وطلابه ونتائجه فقط. RLS يمنع الوصول لبيانات مدرس آخر</p>
          </div>
          <div className="rounded-lg bg-surface-raised p-3">
            <p className="font-medium">student — طالب (عبر رابط)</p>
            <p className="text-xs text-brand-silver mt-1">ليس لديه حساب دائم. يصل عبر محاولة معزولة بمعرف فريد ورموز محدودة الصلاحية</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
