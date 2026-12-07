"use client";
import { Card } from "@/components/ui/Card";
import { IconHelp, IconFileText } from "@/components/ui/Icons";

const guides = [
  { title: "إنشاء اختبار جديد", desc: "اذهب إلى اختباراتي → + إنشاء اختبار، املأ العنوان والمدة، احفظ كمسودة." },
  { title: "إضافة الأسئلة", desc: "افتح الاختبار → تبويب الأسئلة → + إضافة سؤال → اختر النوع واملأ البيانات." },
  { title: "نشر الاختبار ومشاركته", desc: "من صفحة الاختبار اضغط نشر، ثم انسخ رابط المشاركة وأرسله للطلاب." },
  { title: "متابعة الطلاب", desc: "صفحة المراقبة تعرض الاختبارات النشطة، افتح أي اختبار لعرض محاولات الطلاب لحظياً." },
  { title: "التصحيح اليدوي", desc: "الأسئلة المقالية والإجابة القصيرة تظهر في صفحة التصحيح بعد التسليم." },
  { title: "إدارة الطلاب والمجموعات", desc: "أضف طلابك من صفحة الطلاب، ونظّمهم في مجموعات لتصفية أفضل." },
];

export default function HelpPage() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">المساعدة والدعم</h1>
        <p className="text-sm text-brand-silver">دليل سريع لاستخدام المنصة</p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {guides.map((g, i) => (
          <Card key={i}>
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-purple/10 text-brand-purple shrink-0">
                <IconFileText className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold">{g.title}</p>
                <p className="text-sm text-brand-silver mt-1">{g.desc}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="text-center">
        <IconHelp className="h-10 w-10 mx-auto text-brand-purple mb-3" />
        <p className="font-semibold">تحتاج مساعدة أخرى؟</p>
        <p className="text-sm text-brand-silver mt-1">تواصل مع فريق الدعم</p>
        <a href="mailto:support@manar.sa" className="mt-3 inline-block text-brand-purple hover:underline font-medium">support@manar.sa</a>
      </Card>
    </div>
  );
}
