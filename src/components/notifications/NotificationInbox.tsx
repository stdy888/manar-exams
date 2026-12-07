"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getMyNotifications, markAsRead, markAllAsRead, type NotificationRow } from "@/lib/services/notifications";
import { IconBell, IconCheck } from "@/components/ui/Icons";

export function NotificationInbox() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    const result = await getMyNotifications();
    setItems(result.data ?? []);
    setError(result.error ?? "");
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    getMyNotifications().then((result) => {
      if (!active) return;
      setItems(result.data ?? []);
      setError(result.error ?? "");
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function handleRead(id: string) {
    const result = await markAsRead(id);
    if (result.error) {
      setError(result.error);
      return;
    }
    await load();
  }

  async function handleAll() {
    const result = await markAllAsRead();
    if (result.error) {
      setError(result.error);
      return;
    }
    await load();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">الإشعارات</h1>
          <p className="text-sm text-brand-silver">{items.filter((item) => !item.read).length} إشعار غير مقروء</p>
        </div>
        {items.some((item) => !item.read) && (
          <Button variant="secondary" size="sm" onClick={handleAll}>
            <IconCheck className="mr-2 h-4 w-4" /> تحديد الكل كمقروء
          </Button>
        )}
      </div>

      {error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      <Card>
        {loading ? (
          <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center text-brand-silver">
            <IconBell className="mx-auto mb-3 h-10 w-10 opacity-50" />
            <p className="font-medium">لا توجد إشعارات</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => (
              <div key={item.id} className={`flex items-start gap-4 p-4 ${!item.read ? "bg-brand-purple/5" : ""}`}>
                <div className={`mt-1 grid h-8 w-8 place-items-center rounded-full ${item.kind === "success" ? "bg-emerald-500/10 text-emerald-500" : "bg-brand-purple/10 text-brand-purple"}`}>
                  {item.kind === "success" ? <IconCheck className="h-4 w-4" /> : <IconBell className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <p className="font-semibold">{item.title}</p>
                    {!item.read && <span className="h-2 w-2 rounded-full bg-brand-purple" />}
                  </div>
                  {item.message && <p className="text-sm text-brand-silver">{item.message}</p>}
                  <p className="mt-2 text-xs text-brand-silver">{new Date(item.created_at).toLocaleString("ar")}</p>
                </div>
                <div className="flex flex-col gap-1">
                  {item.link && (
                    <a href={`/api/notifications/${encodeURIComponent(item.id)}/open`} className="rounded-lg px-3 py-2 text-center text-sm hover:bg-surface-raised">
                      فتح
                    </a>
                  )}
                  {!item.read && (
                    <Button size="sm" variant="ghost" onClick={() => handleRead(item.id)}>تحديد كمقروء</Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
