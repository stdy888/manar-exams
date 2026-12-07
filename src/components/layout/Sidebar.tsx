"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

export interface NavItem { label: string; href: string; icon: ReactNode; }

export function Sidebar({
  items, open, onClose, title,
}: { items: NavItem[]; open: boolean; onClose: () => void; title: string }) {
  const pathname = usePathname();
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}
      <aside className={cn(
        "fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-border bg-surface transition-transform lg:static lg:translate-x-0",
        open ? "translate-x-0" : "translate-x-full lg:translate-x-0"
      )}>
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <Logo />
          <button onClick={onClose} className="rounded p-1 text-brand-silver hover:bg-surface-raised lg:hidden">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-3">
          <p className="text-xs uppercase tracking-wider text-brand-silver">{title}</p>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {items.map((item) => {
            const active = pathname === item.href || (item.href !== "/admin" && item.href !== "/teacher" && pathname.startsWith(item.href + "/"));
            return (
              <Link key={item.href} href={item.href} onClick={onClose}
                className={cn(
                  "mb-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                  active
                    ? "bg-brand-purple/10 font-semibold text-brand-purple"
                    : "text-brand-silver hover:bg-surface-raised hover:text-foreground"
                )}>
                <span className="flex h-4 w-4 items-center justify-center [&>svg]:h-4 [&>svg]:w-4">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
