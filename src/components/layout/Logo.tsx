import Link from "next/link";

type Size = "sm" | "md" | "lg" | "xl";
const iconSizes: Record<Size, string> = {
  sm: "h-8",
  md: "h-10",
  lg: "h-14",
  xl: "h-24",
};
const textSizes: Record<Size, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-xl",
  xl: "text-3xl",
};

/** الشعار وحده — يستخدم ملف SVG الأصلي */
export function LogoMark({
  size = "md",
  className = "",
}: {
  size?: Size;
  className?: string;
}) {
  return (
    <img
      src="/brand/manar-logo.svg"
      alt="شعار منار الاختبارات"
      className={`${iconSizes[size]} w-auto ${className}`}
      style={{ filter: "drop-shadow(0 4px 12px rgba(139,92,246,0.4))" }}
    />
  );
}

/** الشعار مع النص */
export function Logo({
  size = "md",
  href = "/",
  showText = true,
}: {
  size?: Size;
  href?: string;
  showText?: boolean;
}) {
  return (
    <Link href={href} className="flex items-center gap-3">
      <LogoMark size={size} />
      {showText && (
        <div className="leading-tight">
          <p className={`font-bold text-foreground ${textSizes[size]}`}>منار الاختبارات</p>
          <p className="text-[10px] tracking-[0.2em] text-brand-silver">MANAR EXAMS</p>
        </div>
      )}
    </Link>
  );
}
