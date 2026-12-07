"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, LogOut, Menu } from "lucide-react";
import { initials } from "@/lib/utils";
import { getUnreadCount } from "@/lib/services/notifications";
import { ThemeToggle } from "./ThemeToggle";

export function Topbar({
  title, user, onMenu, breadcrumb,
}: {
  title: string; user: { name: string; role: string }; onMenu: () => void;
  breadcrumb?: { label: string; href?: string }[];
}) {
  const router = useRouter();
  const [count, setCount] = useState(0);
  const notificationsHref = user.role === "مالك المنصة" ? "/admin/notifications" : "/teacher/notifications";

  useEffect(() => {
    (async () => { setCount(await getUnreadCount()); })();
    const t = setInterval(async () => setCount(await getUnreadCount()), 15000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button onClick={onMenu} className="rounded-lg p-2 text-brand-silver hover:bg-surface-raised lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-base font-semibold">{title}</h1>
            {breadcrumb && (
              <nav className="hidden items-center gap-1 text-xs text-brand-silver sm:flex">
                {breadcrumb.map((c, i) => (
                  <span key={i} className="flex items-center gap-1">
                    {i > 0 && <span>/</span>}
                    {c.href ? <Link href={c.href} className="hover:text-brand-purple">{c.label}</Link> : <span>{c.label}</span>}
                  </span>
                ))}
              </nav>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link href={notificationsHref} className="relative rounded-lg p-2 hover:bg-surface-raised">
            <Bell className="h-4 w-4 text-brand-silver" />
            {count > 0 && (
              <span className="absolute -top-0.5 -left-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>
          <div className="hidden items-center gap-2 rounded-xl border border-border bg-surface px-2 py-1 sm:flex">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-brand-purple text-xs font-bold text-white">
              {initials(user.name)}
            </div>
            <div className="leading-tight">
              <p className="text-xs font-medium">{user.name}</p>
              <p className="text-[10px] text-brand-silver">{user.role}</p>
            </div>
          </div>
          <button onClick={() => router.push("/login")} className="rounded-lg p-2 text-brand-silver hover:bg-surface-raised" title="خروج">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
