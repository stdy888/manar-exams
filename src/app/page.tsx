import Link from "next/link";
import {
  FileText, Users, BarChart3, Shield, ArrowLeft, CheckCircle2,
  Monitor, Heart, Zap, Plus, GraduationCap, Building2, School, Gift
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Footer } from "@/components/layout/Footer";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* FREE TRIAL BANNER */}
      <div className="border-b border-border/40 bg-gradient-to-l from-emerald-500/10 via-brand-purple/10 to-transparent py-2">
        <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-5 text-center text-[11px] sm:text-xs">
          <Gift className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          <span className="text-brand-silver">
            <b className="text-foreground">التسجيل الأول مجاني بالكامل</b> — جرّب كل المزايا بدون بطاقة ائتمان
          </span>
          <Link href="/signup" className="hidden font-medium text-brand-purple hover:underline sm:inline">سجّل ←</Link>
        </div>
      </div>

      {/* NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Logo />
          <nav className="hidden items-center gap-7 text-sm lg:flex">
            <a href="#about" className="text-brand-silver hover:text-foreground">عن المنصة</a>
            <a href="#features" className="text-brand-silver hover:text-foreground">المزايا</a>
            <a href="#how" className="text-brand-silver hover:text-foreground">كيف يعمل</a>
            <a href="#offer" className="text-brand-silver hover:text-foreground">ماذا نقدم</a>
            <a href="#faq" className="text-brand-silver hover:text-foreground">أسئلة</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="hidden rounded-lg px-3.5 py-2 text-sm text-brand-silver hover:bg-surface-raised hover:text-foreground sm:block">
              دخول
            </Link>
            <Link href="/signup" className="rounded-lg bg-brand-purple px-4 py-2 text-sm font-medium text-white shadow-lg shadow-brand-purple/25 transition hover:bg-brand-violet">
              ابدأ الآن
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-32 right-1/4 h-[500px] w-[500px] rounded-full bg-brand-purple/20 blur-[130px]" />
          <div className="absolute bottom-0 left-1/4 h-[400px] w-[400px] rounded-full bg-brand-burgundy/15 blur-[130px]" />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
              backgroundSize: "32px 32px",
            }}
          />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          {/* Right column - welcome & identity */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-surface/80 px-3 py-1.5 text-xs">
              <img src="/brand/manar-logo.svg" alt="" className="h-4 w-auto" />
              <span className="text-brand-silver">تحت مظلة منار البيانات التعليمية</span>
            </div>

            <h1 className="mt-7 text-4xl font-black leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.6rem]">
              مرحباً بك في
              <br />
              <span className="gradient-brand-text">منار الاختبارات</span>
            </h1>

            <p className="mt-6 max-w-lg text-[15px] leading-8 text-brand-silver">
              منارة للعلم والمعرفة. منصة عربية أُنشئت لتمنح المدرس أدواته الحقيقية، وتمنح الطالب تجربة اختبار كريمة.
              <b className="text-foreground"> فرع من منصة منار البيانات التعليمية</b>، ومكمّل لرؤيتها في خدمة التعليم الرقمي العربي.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="group inline-flex items-center gap-2 rounded-xl bg-brand-purple px-5 py-3 text-sm font-bold text-white shadow-xl shadow-brand-purple/30 transition hover:bg-brand-violet"
              >
                اطلب الانضمام مجاناً
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              </Link>
              <a
                href="#about"
                className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-medium text-foreground transition hover:bg-surface"
              >
                تعرّف علينا
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-brand-silver">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> بدون تطبيق للطالب</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> عربي 100%</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> فترة تجريبية مجانية</span>
            </div>
          </div>

          {/* Left column - PREMIUM ANALYTICS DASHBOARD */}
          <div className="relative">
            <div className="absolute -inset-8 rounded-[32px] bg-gradient-to-br from-brand-purple/25 via-transparent to-brand-burgundy/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
              <div className="flex items-center justify-between border-b border-border bg-surface-raised px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-full bg-red-500/70" />
                  <div className="h-2 w-2 rounded-full bg-amber-500/70" />
                  <div className="h-2 w-2 rounded-full bg-emerald-500/70" />
                </div>
                <span className="text-[10px] text-brand-silver">نظرة عامة</span>
                <div className="flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  مباشر
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-surface-raised p-3 text-center">
                    <p className="text-2xl font-black text-foreground tabular-nums">12</p>
                    <p className="mt-0.5 text-[9px] text-brand-silver">اختبار</p>
                  </div>
                  <div className="rounded-lg bg-surface-raised p-3 text-center">
                    <p className="text-2xl font-black text-brand-purple tabular-nums">245</p>
                    <p className="mt-0.5 text-[9px] text-brand-silver">محاولة</p>
                  </div>
                  <div className="rounded-lg bg-surface-raised p-3 text-center">
                    <p className="text-2xl font-black text-emerald-500 tabular-nums">89%</p>
                    <p className="mt-0.5 text-[9px] text-brand-silver">نجاح</p>
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-surface-raised p-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-medium text-foreground">نشاط الأسبوع</p>
                    <span className="text-[9px] text-emerald-500">+24%</span>
                  </div>
                  <div className="flex items-end justify-between gap-1 h-14">
                    {[45, 62, 38, 78, 55, 90, 72].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div className="w-full rounded-t-sm bg-gradient-to-t from-brand-purple to-brand-violet" style={{ height: `${h}%` }} />
                        <span className="text-[8px] text-brand-silver">
                          {["س","أ","ث","أ","خ","ج","س"][i]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-surface-raised p-2.5">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                      <p className="text-[9px] text-brand-silver">محاولات نشطة</p>
                    </div>
                    <p className="text-lg font-black tabular-nums">8</p>
                  </div>
                  <div className="rounded-lg bg-surface-raised p-2.5">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-purple" />
                      <p className="text-[9px] text-brand-silver">متوسط الدرجات</p>
                    </div>
                    <p className="text-lg font-black tabular-nums">78%</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -top-4 -left-4 hidden sm:flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 shadow-xl">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-medium">مباشر</span>
            </div>
            <div className="absolute -bottom-4 -right-4 hidden sm:flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 shadow-xl">
              <div className="h-6 w-6 rounded-full bg-gradient-to-br from-brand-purple to-brand-violet flex items-center justify-center text-[8px] text-white font-bold">م</div>
              <div>
                <p className="text-[9px] font-medium">مصححة تلقائياً</p>
                <p className="text-[8px] text-brand-silver">خلال ثانية</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="border-t border-border/40 py-24">
        <div className="mx-auto max-w-6xl px-5">
          <div className="grid gap-16 lg:grid-cols-[auto_1fr] lg:items-center">
            <div className="mx-auto lg:mx-0">
              <div className="relative">
                <div className="absolute -inset-8 rounded-[32px] bg-gradient-to-br from-brand-purple/20 via-transparent to-brand-burgundy/15 blur-2xl" />
                <div className="relative rounded-3xl border border-border bg-surface p-8 shadow-2xl">
                  <img src="/brand/manar-logo.svg" alt="منار الاختبارات" className="h-32 w-auto" />
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs font-bold tracking-[0.25em] text-brand-purple">من نحن</p>
              <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
                منصة تعليمية عربية. مبنية على قناعة.
              </h2>
              <div className="mt-6 space-y-4 text-sm leading-8 text-brand-silver">
                <p>
                  <b className="text-foreground">منار الاختبارات</b> ليست مجرد أداة أخرى لإنشاء الاختبارات. هي امتداد طبيعي لرؤية <b className="text-foreground">منار البيانات التعليمية</b> — أن تكون التقنية في خدمة التعليم، لا عبئاً عليه.
                </p>
                <p>
                  أردنا للمدرس العربي أداةً تعترف بوقته. تُنقص خطواته، لا تُضيفها. وتُعطيه متابعة حقيقية لطلابه، لا مجرد أرقام.
                </p>
                <p>
                  وأردنا للطالب تجربة كريمة. لا تسجيل، لا تثبيت، لا تعقيد. يفتح الرابط، يكتب اسمه، يؤدي اختباره، ويعود لحياته.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-border pt-6 text-xs text-brand-silver">
                <div className="flex items-center gap-2">
                  <img src="/brand/manar-logo.svg" alt="" className="h-4 w-auto" /> فرع من منار البيانات
                </div>
                <div className="h-3 w-px bg-border" />
                <div>منارة للعلم والمعرفة</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VALUES */}
      <section className="border-t border-border/40 bg-surface/20 py-24">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl">
            <p className="text-xs font-bold tracking-[0.25em] text-brand-purple">قيمنا</p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
              ثلاث قيم لا نتنازل عنها
            </h2>
          </div>
          <div className="mt-16 grid gap-10 md:grid-cols-3">
            {[
              { icon: Heart, title: "احترام المدرس", desc: "وقتك ثمين. كل قرار تصميمي اتُّخذ ليُوفّر عليك دقيقة أو يمنع عنك خطأً. لا ميزات ترفيهية، لا إضافات لا تحتاجها." },
              { icon: Shield, title: "خصوصية الطالب", desc: "بيانات طلابك ليست ملكنا. عزل كامل بين المدرسين، تشفير للبيانات، ولا اطلاع لأي طرف على محتوى اختباراتك." },
              { icon: Zap, title: "بساطة دون تنازل", desc: "نؤمن أن البساطة ليست نقصاً في القدرة. الواجهة هادئة، لكن ما تحتها معقّد بما يكفي لخدمة كل حالة." },
            ].map((v, i) => {
              const Icon = v.icon;
              return (
                <div key={i}>
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-brand-purple/10 text-brand-purple">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold">{v.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-brand-silver">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURES DETAILED */}
      <section id="features" className="border-t border-border/40 py-24">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl mb-16">
            <p className="text-xs font-bold tracking-[0.25em] text-brand-purple">المزايا</p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
              ما يجعلك تكمل اختبارك كاملاً هنا
            </h2>
            <p className="mt-4 text-sm leading-7 text-brand-silver">
              ليس "أدوات". أربع قدرات أساسية تعمل معاً بسلاسة.
            </p>
          </div>
          <div className="space-y-16">
            {[
              {
                n: "01", title: "بناء اختبار كامل في دقائق",
                desc: "من المعلومات الأساسية إلى النشر. معالج خطوة بخطوة لا يُفقدك أي بيانات، يسمح بالرجوع لأي خطوة، ويحفظ تلقائياً.",
                detail: ["6 أنواع أسئلة (اختيار، صح/خطأ، متعدد، قصير، مقالي، رقمي)", "مؤقت إجمالي + مؤقت مستقل لكل سؤال", "ترتيب عشوائي للأسئلة والخيارات", "معاينة كاملة كالطالب قبل النشر"],
                Icon: FileText,
              },
              {
                n: "02", title: "دخول طالب بلا احتكاك",
                desc: "لا حساب. لا تسجيل. لا تثبيت. الطالب يفتح الرابط، يقرأ التعليمات، يكتب اسمه، يبدأ. هذا كل شيء.",
                detail: ["روابط آمنة برموز عشوائية لا يمكن تخمينها", "اختيارياً: رمز دخول لحماية إضافية", "استئناف تلقائي بعد إغلاق المتصفح", "منع المحاولات المتكررة بنفس الاسم"],
                Icon: Users,
              },
              {
                n: "03", title: "متابعة لحظية أثناء الاختبار",
                desc: "شاشة واحدة تُظهر كل طالب: من بدأ، من أجاب، من يحتاج مساعدة. بتحديث تلقائي كل ثانية دون إعادة تحميل.",
                detail: ["حالة اتصال كل طالب (متصل/منقطع)", "مؤقت الوقت المتبقي لكل محاولة", "أحداث أمنية: مغادرة الصفحة، نسخ، محاولات أخرى", "إجراءات فورية: تمديد، إنهاء، إعادة، رسالة"],
                Icon: Monitor,
              },
              {
                n: "04", title: "تصحيح ذكي وتقارير مفيدة",
                desc: "تصحيح آلي فوري للأسئلة الموضوعية. تصحيح يدوي منظّم للمقالية. ثم تقارير تكشف ما لم تلاحظه بنفسك.",
                detail: ["توزيع الدرجات وأداء كل سؤال", "الأسئلة الأصعب والأسهل تلقائياً", "تصدير النتائج CSV وطباعة PDF", "اعتماد جماعي بنقرة واحدة"],
                Icon: BarChart3,
              },
            ].map((f, i) => {
              const Icon = f.Icon;
              return (
                <div key={i} className="grid gap-8 border-t border-border pt-10 lg:grid-cols-[auto_1fr]">
                  <span className="text-6xl font-black leading-none text-brand-purple/15 tabular-nums sm:text-7xl">{f.n}</span>
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-purple/10 text-brand-purple">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-xl font-bold">{f.title}</h3>
                    </div>
                    <p className="mt-3 text-sm leading-7 text-brand-silver">{f.desc}</p>
                    <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                      {f.detail.map((d, j) => (
                        <li key={j} className="flex items-start gap-2 text-xs text-brand-silver">
                          <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-[9px] text-emerald-500">✓</span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="border-t border-border/40 bg-surface/20 py-24">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl mb-16">
            <p className="text-xs font-bold tracking-[0.25em] text-brand-purple">الرحلة</p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
              أربع خطوات. لا حاجة لشرح.
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              { n: "01", t: "اكتب السؤال", d: "ستة أنواع. تحكم كامل في الخيارات والإجابات والدرجات." },
              { n: "02", t: "اضبط الوقت", d: "مدة كلية، مؤقت لكل سؤال، عدد محاولات، نافذة زمنية." },
              { n: "03", t: "أرسل الرابط", d: "الطالب يفتح. يقرأ. يبدأ. بدون تسجيل أو تحميل." },
              { n: "04", t: "اعرف النتيجة", d: "تصحيح آلي فوري. تقارير لكل طالب وسؤال." },
            ].map((s, i) => (
              <div key={i} className="relative">
                <div className="rounded-xl border border-border bg-surface p-5">
                  <span className="text-[10px] font-bold tracking-widest text-brand-purple">{s.n}</span>
                  <h3 className="mt-2 text-base font-bold">{s.t}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-brand-silver">{s.d}</p>
                </div>
                {i < 3 && (
                  <div className="absolute top-1/2 -left-3 hidden text-brand-purple/30 lg:block">
                    <ArrowLeft className="h-5 w-5" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* OFFER — WHAT WE OFFER + FREE TRIAL */}
      <section id="offer" className="border-t border-border/40 py-24">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-xl mb-16">
            <p className="text-xs font-bold tracking-[0.25em] text-brand-purple">ماذا نقدم</p>
            <h2 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
              منصة تناسب الجميع
            </h2>
            <p className="mt-4 text-sm leading-7 text-brand-silver">
              سواء كنت مدرساً فردياً أو مؤسسة تعليمية، المنصة تتكيف مع حجمك واحتياجك.
            </p>
          </div>

          {/* For whom */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-16">
            {[
              { icon: GraduationCap, title: "المدرس الفردي", desc: "تصحيح 30 ورقة يدوياً؟ لا. صحّح 30 اختباراً في ثانية." },
              { icon: Building2, title: "المدارس", desc: "تنسيق بين 10 مدرسين؟ إدارة موحدة، تقارير موحدة." },
              { icon: School, title: "المعاهد والمراكز", desc: "قياس المستوى قبل وبعد؟ تقارير تُظهر التقدم فعلاً." },
              { icon: Users, title: "الجامعات", desc: "500 طالب في اختبار واحد؟ نعم، بلا مشاكل." },
            ].map((aud, i) => {
              const Icon = aud.icon;
              return (
                <div key={i} className="rounded-xl border border-border bg-surface p-5 transition hover:border-brand-purple/40">
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-purple/10 text-brand-purple">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold">{aud.title}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-brand-silver">{aud.desc}</p>
                </div>
              );
            })}
          </div>

          {/* What's included + Free trial */}
          <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
            <div>
              <h3 className="text-2xl font-bold leading-tight">كل ما تحتاجه، في مكان واحد</h3>
              <p className="mt-3 text-sm leading-7 text-brand-silver">
                لا خطط معقدة، لا ميزات مخفية. كل ما يلي متاح من اليوم الأول.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  "اختبارات غير محدودة (حسب الباقة)",
                  "جميع أنواع الأسئلة الستة",
                  "إدارة طلاب ومجموعات",
                  "مراقبة حية أثناء الاختبار",
                  "تصحيح آلي وتقارير مفصلة",
                  "تصدير النتائج CSV و PDF",
                  "بنك أسئلة متكامل",
                  "دعم فني عبر واتساب وتيليجرام",
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Free trial card */}
            <div className="relative">
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-emerald-500/20 to-transparent blur-2xl" />
              <div className="relative rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">
                  <Gift className="h-3 w-3" /> عرض الإطلاق
                </div>
                <h3 className="mt-4 text-2xl font-black leading-tight">
                  مجاناً بالكامل للتسجيل الأول
                </h3>
                <p className="mt-3 text-sm leading-7 text-brand-silver">
                  سجّل الآن واستفد من فترة تجريبية كاملة. جميع المزايا متاحة. لا بطاقة ائتمان، لا التزام.
                </p>
                <div className="mt-5 space-y-2 text-xs text-brand-silver">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> كل المزايا بلا قيود
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> بدون التزام طويل
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> تفعيل فوري عبر واتساب
                  </div>
                </div>
                <Link
                  href="/signup"
                  className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-600"
                >
                  ابدأ فترتك المجانية <ArrowLeft className="h-4 w-4" />
                </Link>
                <p className="mt-3 text-[10px] text-brand-silver">
                  اطلب الانضمام، وسيتواصل معك فريقنا خلال ساعات لتفعيل حسابك.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-border/40 bg-surface/20 py-24">
        <div className="mx-auto max-w-3xl px-5">
          <div className="text-center mb-14">
            <p className="text-xs font-bold tracking-[0.25em] text-brand-purple">أسئلة شائعة</p>
            <h2 className="mt-3 text-3xl font-black sm:text-4xl">ما قد يشغل بالك</h2>
          </div>
          <div className="space-y-2">
            {[
              { q: "هل يحتاج الطالب لحساب؟", a: "لا. الطالب يفتح الرابط، يكتب اسمه، يبدأ الاختبار. لا تسجيل، لا تثبيت تطبيق، لا خطوات وسيطة." },
              { q: "ماذا لو انقطع الإنترنت أثناء الاختبار؟", a: "الإجابات محفوظة محلياً على جهاز الطالب ومتزامنة مع الخادم. عند عودة الاتصال، يستأنف من حيث توقف دون فقدان أي إجابة." },
              { q: "هل بياناتي وبيانات طلابي سرية؟", a: "كل مدرس يرى اختباراته وطلابه فقط. عزل كامل مبني على مستوى قاعدة البيانات (RLS). لا يستطيع أي مدرس أو إداري الوصول لبياناتك دون تصريح صريح." },
              { q: "ما أنواع الأسئلة المدعومة؟", a: "ستة أنواع: اختيار متعدد (إجابة واحدة)، صح/خطأ، متعدد الإجابات، إجابة قصيرة، مقالية تحتاج تصحيحاً يدوياً، ورقمية مع هامش خطأ." },
              { q: "كيف أحصل على الفترة المجانية؟", a: "اضغط 'ابدأ الآن' أو 'اطلب الانضمام'، واملأ بياناتك. سيتواصل معك فريق الدعم خلال ساعات لتفعيل حسابك بفترة تجريبية كاملة. بدون بطاقة ائتمان." },
            ].map((f, i) => (
              <details key={i} className="group rounded-lg border border-border bg-surface">
                <summary className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3.5">
                  <span className="text-sm font-medium">{f.q}</span>
                  <span className="text-brand-purple transition group-open:rotate-45">+</span>
                </summary>
                <p className="border-t border-border px-4 py-3 text-sm leading-7 text-brand-silver">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-border/40 py-24">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute top-1/2 left-1/2 h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-purple/15 blur-[100px]" />
        </div>
        <div className="mx-auto max-w-3xl px-5 text-center">
          <div className="mx-auto mb-8 inline-flex rounded-2xl border border-border bg-surface p-4 shadow-xl">
            <img src="/brand/manar-logo.svg" alt="منار الاختبارات" className="h-16 w-auto" />
          </div>
          <h2 className="text-3xl font-black leading-tight sm:text-4xl">
            جاهز لتجربتها؟
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-brand-silver">
            اطلب الانضمام مجاناً، وسنتواصل معك عبر واتساب لتفعيل حسابك خلال ساعات. لا التزام، لا بطاقة ائتمان.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="group inline-flex items-center gap-2 rounded-xl bg-brand-purple px-6 py-3 text-sm font-bold text-white shadow-xl shadow-brand-purple/25 transition hover:bg-brand-violet">
              اطلب الانضمام مجاناً
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            </Link>
            <Link href="/feedback" className="rounded-xl border border-border px-6 py-3 text-sm font-medium transition hover:bg-surface">
              شاركنا ملاحظتك
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
