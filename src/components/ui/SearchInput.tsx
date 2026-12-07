"use client";
import { Search } from "lucide-react";
import { InputHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  onClear?: () => void;
}

export const SearchInput = forwardRef<HTMLInputElement, Props>(function SearchInput(
  { className, onClear, value, ...rest },
  ref
) {
  return (
    <div className="relative w-full">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-silver"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        ref={ref}
        value={value}
        className={cn(
          "h-10 w-full rounded-xl border border-border bg-surface-raised pr-10 pl-3 text-sm text-foreground placeholder:text-brand-silver/60 focus:border-brand-purple focus:outline-none focus:ring-2 focus:ring-brand-purple/20",
          className
        )}
        {...rest}
      />
      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          className="absolute left-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-brand-silver hover:bg-border"
        >
          ✕
        </button>
      )}
    </div>
  );
});
