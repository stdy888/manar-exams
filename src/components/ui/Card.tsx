import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn(
      "rounded-xl border border-border/70 bg-surface p-5 shadow-sm transition-all duration-200",
      className
    )} {...rest} />
  );
}

export function StatCard({
  label, value, hint, icon, tone = "brand", trend,
}: {
  label: string; value: string | number; hint?: string;
  icon?: React.ReactNode;
  tone?: "brand" | "success" | "warning" | "danger";
  trend?: "up" | "down";
}) {
  const tones = {
    brand: "bg-brand-purple/10 text-brand-purple",
    success: "bg-emerald-500/10 text-emerald-500",
    warning: "bg-amber-500/10 text-amber-500",
    danger: "bg-rose-500/10 text-rose-500",
  } as const;

  return (
    <div className="group flex flex-col justify-between rounded-xl border border-border/70 bg-surface p-5 shadow-sm transition-all duration-200 hover:border-brand-purple/30 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-brand-silver">{label}</p>
        {icon && (
          <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-110", tones[tone])}>
            {icon}
          </div>
        )}
      </div>
      <div className="mt-4">
        <p className="text-3xl font-bold tracking-tight text-foreground tabular-nums">{value}</p>
        {hint && <p className="mt-1 text-xs text-brand-silver">{hint}</p>}
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-border/70 bg-surface p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 animate-pulse rounded bg-surface-raised" />
        <div className="h-9 w-9 animate-pulse rounded-lg bg-surface-raised" />
      </div>
      <div className="mt-4 h-8 w-16 animate-pulse rounded bg-surface-raised" />
    </div>
  );
}
