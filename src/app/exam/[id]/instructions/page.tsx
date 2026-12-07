"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/layout/Logo";
import { IconClock, IconExam, IconCheckCircle, IconAlert, IconCheck } from "@/components/ui/Icons";

const VERSES = [
  { text: "يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَكُونُوا مَعَ الصَّادِقِينَ", source: "سورة التوبة، الآية 119" },
  { text: "وَلَا تَلْبِسُوا الْحَقَّ بِالْبَاطِلِ وَتَكْتُمُوا الْحَقَّ وَأَنتُمْ تَعْلَمُونَ", source: "سورة البقرة، الآية 42" },
  { text: "وَاتَّقُوا اللَّهَ وَيُعَلِّمُكُمُ اللَّهُ ۗ وَاللَّهُ بِكُلِّ شَيْءٍ عَلِيمٌ", source: "سورة البقرة، الآية 282" },
];

const HADITHS = [
  { text: "مَن غَشَّنا فليسَ مِنَّا", source: "رواه مسلم" },
  { text: "إنَّ اللهَ يُحِبُّ إذا عَمِلَ أحدُكم عملًا أن يُتْقِنَه", source: "رواه الطبراني" },
];

const TIPS = [
  "أجب بما تعلمته، لا بما ينقله الآخرون.",
  "الدرجة الحقيقية هي التي تعكس مستواك.",
  "الأمانة العلمية أساس نجاحك.",
  "ثق بما تعلمته، وابدأ بهدوء.",
  "لا تجعل الحصول على درجة يسبق قيمة التعلم.",
];

const DEFAULT_INTEGRITY = "عزيزي الطالب، هذا الاختبار فرصة لإظهار ما تعلمته بجهدك وفهمك. احرص على الأمانة العلمية، وأجب بنفسك دون الاستعانة بوسائل غير مسموح بها. فالهدف ليس الحصول على درجة فقط، بل معرفة مستواك الحقيقي وتطوير قدراتك.";

function InstructionsPageInner() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const token = search.get("t");
  const studentName = search.get("name");
  const code = search.get("code");

  const [exam, setExam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    (async () => {
      const url = token ? `/api/public/exam/${id}?t=${token}` : `/api/public/exam/${id}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) { setError(data.error); setLoading(false); return; }
      setExam(data);
      setLoading(false);
    })();
  }, [id, token]);

  async function start() {
    if (!agreed) return setError("يجب الموافقة على التعليمات");
    if (!studentName) return router.push(`/exam/${id}${token ? `?t=${token}` : ""}`);
    setStarting(true); setError("");

    const previousAttemptId = localStorage.getItem(`attempt_${id}`) ?? sessionStorage.getItem(`attempt_${id}`);
    const res = await fetch(`/api/public/exam/${id}/start`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_name: studentName, code, attempt_id: previousAttemptId, token }),
    });
    const data = await res.json();
    setStarting(false);
    if (!res.ok) return setError(data.error);

    sessionStorage.setItem(`attempt_${id}`, data.attempt.id);
    localStorage.setItem(`attempt_${id}`, data.attempt.id);
    sessionStorage.setItem(`questions_${id}`, JSON.stringify(data.questions));
    sessionStorage.setItem(`exam_${id}`, JSON.stringify(exam));
    sessionStorage.setItem(`settings_${id}`, JSON.stringify(data.settings || {}));
    sessionStorage.setItem(`expires_${id}`, data.attempt.expires_at);
    router.push(`/exam/${id}/take`);
  }

  if (loading) return <div className="grid min-h-screen place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (error && !exam) return (
    <div className="grid min-h-screen place-items-center p-4" dir="rtl">
      <Card className="max-w-md text-center py-12">
        <IconAlert className="h-12 w-12 mx-auto text-rose-500 mb-3" />
        <p className="text-rose-500 font-medium">{error}</p>
        <Logo size="sm" />
      </Card>
    </div>
  );

  const verse = exam?.guidance_verse ? VERSES.find(v => v.text === exam.guidance_verse) : null;
  const hadith = exam?.guidance_hadith ? HADITHS.find(h => h.text === exam.guidance_hadith) : null;
  const tips = exam?.guidance_tips ? TIPS.filter(t => exam.guidance_tips.includes(t)) : [];
  const showGuidance = exam?.show_guidance;

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8" dir="rtl">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex justify-center py-2"><Logo /></div>

        <div className="text-center">
          <h1 className="text-2xl font-bold">تعليمات الاختبار</h1>
          <p className="text-sm text-brand-silver mt-1">اقرأ التعليمات بعناية قبل البدء</p>
        </div>

        {/* Exam Summary */}
        <Card>
          <h2 className="font-semibold mb-3">{exam.title}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg bg-surface-raised p-3 text-center">
              <IconClock className="h-4 w-4 mx-auto text-brand-purple mb-1" />
              <p className="text-lg font-bold">{exam.duration_minutes}</p>
              <p className="text-xs text-brand-silver">دقيقة</p>
            </div>
            <div className="rounded-lg bg-surface-raised p-3 text-center">
              <IconExam className="h-4 w-4 mx-auto text-brand-purple mb-1" />
              <p className="text-lg font-bold">{exam.questions_count}</p>
              <p className="text-xs text-brand-silver">سؤال</p>
            </div>
            <div className="rounded-lg bg-surface-raised p-3 text-center">
              <IconCheckCircle className="h-4 w-4 mx-auto text-brand-purple mb-1" />
              <p className="text-lg font-bold">{Number(exam.total_points)}</p>
              <p className="text-xs text-brand-silver">درجة</p>
            </div>
            <div className="rounded-lg bg-surface-raised p-3 text-center">
              <p className="text-lg font-bold">{exam.max_attempts}</p>
              <p className="text-xs text-brand-silver">محاولات</p>
            </div>
          </div>
        </Card>

        {/* Teacher instructions */}
        {exam.instructions && (
          <Card>
            <h3 className="font-semibold mb-2">تعليمات المدرس</h3>
            <p className="text-sm text-brand-silver whitespace-pre-wrap leading-relaxed">{exam.instructions}</p>
          </Card>
        )}

        {/* Integrity Message */}
        <Card className="border-brand-purple/30 bg-brand-purple/5">
          <h3 className="font-semibold mb-2 text-brand-purple">رسالة الأمانة العلمية</h3>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {exam.custom_message || DEFAULT_INTEGRITY}
          </p>
        </Card>

        {/* Guidance (if enabled) */}
        {showGuidance && (
          <>
            {verse && (
              <Card className="border-emerald-500/20 bg-emerald-500/5">
                <h3 className="font-semibold mb-2 text-emerald-500">قال الله تعالى</h3>
                <p className="text-base leading-loose font-medium text-center" dir="rtl">﴿ {verse.text} ﴾</p>
                <p className="text-xs text-brand-silver text-center mt-2">{verse.source}</p>
              </Card>
            )}
            {hadith && (
              <Card className="border-emerald-500/20 bg-emerald-500/5">
                <h3 className="font-semibold mb-2 text-emerald-500">قال رسول الله ﷺ</h3>
                <p className="text-base leading-loose text-center">« {hadith.text} »</p>
                <p className="text-xs text-brand-silver text-center mt-2">{hadith.source}</p>
              </Card>
            )}
            {tips.length > 0 && (
              <Card>
                <h3 className="font-semibold mb-2">نصائح</h3>
                <ul className="space-y-1 text-sm text-brand-silver">
                  {tips.map((t, i) => <li key={i} className="flex items-start gap-2"><span className="text-emerald-500">•</span> {t}</li>)}
                </ul>
              </Card>
            )}
          </>
        )}

        {/* General rules */}
        <Card>
          <h3 className="font-semibold mb-2">قواعد الاختبار</h3>
          <ul className="space-y-2 text-sm text-brand-silver">
            <li className="flex items-start gap-2"><IconCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> اقرأ السؤال جيداً قبل الإجابة</li>
            <li className="flex items-start gap-2"><IconCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> لا تغلق صفحة الاختبار قبل التسليم</li>
            <li className="flex items-start gap-2"><IconCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> لا تشارك رابط الاختبار مع الآخرين</li>
            <li className="flex items-start gap-2"><IconCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> تأكد من استقرار الاتصال قبل البدء</li>
            <li className="flex items-start gap-2"><IconCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" /> راجع إجاباتك قبل التسليم إذا كان الرجوع مسموحاً</li>
          </ul>
        </Card>

        {/* Agreement */}
        <Card className="border-2 border-brand-purple/40">
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-1 accent-brand-purple h-5 w-5 shrink-0" />
            <span className="text-sm font-medium">
              قرأت التعليمات وأوافق على البدء. أقر بأنني سأؤدي الاختبار بنزاهة وأمانة علمية.
            </span>
          </label>
        </Card>

        {error && <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-sm text-rose-500">{error}</div>}

        <Button onClick={start} disabled={!agreed || starting} loading={starting} className="w-full" size="lg">
          {starting ? "جارٍ بدء الاختبار..." : "بدء الاختبار الآن"}
        </Button>

        <p className="text-center text-xs text-brand-silver pb-4">
          سيبدأ الوقت بالاحتساب مباشرة بعد الضغط على "بدء الاختبار"
        </p>
      </div>
    </div>
  );
}

export default function InstructionsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <InstructionsPageInner />
    </Suspense>
  );
}
