"use client";
import { InputHTMLAttributes, forwardRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  { label, error, icon, action, className, id, ...rest }, ref
) {
  const inputId = id || rest.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={inputId} className="text-sm font-medium text-foreground">{label}</label>}
      <div className="relative">
        {icon && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-silver">{icon}</span>}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "h-11 w-full rounded-xl border border-border bg-surface-raised px-4 text-sm text-foreground placeholder:text-brand-silver/50 focus:border-brand-purple focus:outline-none focus:ring-2 focus:ring-brand-purple/20",
            Boolean(icon) && "pr-10",
            Boolean(action) && "pl-14",
            error && "border-danger focus:border-danger",
            className
          )}
          {...rest}
        />
        {action && <span className="absolute left-2 top-1/2 -translate-y-1/2">{action}</span>}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
});
