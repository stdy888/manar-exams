"use client";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function BackButton({ 
  href, label = "رجوع", className 
}: { href?: string; label?: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      onClick={() => href ? router.push(href) : router.back()}
      className={cn(
        "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-brand-silver transition hover:bg-surface-raised hover:text-foreground",
        className
      )}
    >
      <ArrowRight className="h-4 w-4" />
      {label}
    </button>
  );
}
