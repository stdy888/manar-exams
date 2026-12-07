"use client";
import { useState } from "react";
import { Sidebar, NavItem } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Footer } from "./Footer";

export function DashboardShell({
  items, sidebarTitle, title, user, breadcrumb, children,
}: {
  items: NavItem[]; sidebarTitle: string; title: string;
  user: { name: string; role: string };
  breadcrumb?: { label: string; href?: string }[];
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen">
      <Sidebar items={items} open={open} onClose={() => setOpen(false)} title={sidebarTitle} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} user={user} onMenu={() => setOpen(true)} breadcrumb={breadcrumb} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
