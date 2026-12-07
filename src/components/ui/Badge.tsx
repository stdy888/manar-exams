import { cn } from "@/lib/utils";

type Tone = "gray" | "brand" | "success" | "warning" | "danger" | "info";

const tones: Record<Tone, string> = {
  gray: "bg-border/40 text-brand-silver",
  brand: "bg-brand-purple/15 text-brand-purple",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  danger: "bg-danger/15 text-danger",
  info: "bg-info/15 text-info",
};

export function Badge({
  tone = "gray", children, className,
}: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}
