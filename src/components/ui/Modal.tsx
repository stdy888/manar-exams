"use client";
import { ReactNode } from "react";
import { Button } from "./Button";

export function Modal({
  open, onClose, title, children, footer, size = "md",
}: {
  open: boolean; onClose: () => void; title: string; children: ReactNode;
  footer?: ReactNode; size?: "sm" | "md" | "lg";
}) {
  if (!open) return null;
  const sizes = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-3xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={`w-full ${sizes[size]} rounded-2xl border border-border bg-surface p-6 shadow-2xl`}>
        <div className="mb-4 flex items-start justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-brand-silver hover:bg-surface-raised hover:text-foreground">✕</button>
        </div>
        <div className="mb-6">{children}</div>
        <div className="flex justify-end gap-2">
          {footer || <Button variant="secondary" onClick={onClose}>إغلاق</Button>}
        </div>
      </div>
    </div>
  );
}
