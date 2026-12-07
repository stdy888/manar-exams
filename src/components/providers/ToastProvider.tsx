"use client";
import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { getMyNotifications, type NotificationRow } from "@/lib/services/notifications";

type ToastKind = "success" | "error" | "info" | "warning" | "message";
interface Toast { id: string; title: string; message?: string; kind: ToastKind; link?: string; }
interface ToastCtx { show: (t: Omit<Toast, "id">) => void; }

const Ctx = createContext<ToastCtx>({ show: () => {} });
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback((t: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 6000);
  }, []);

  useEffect(() => {
    let active = true;
    let initialized = false;
    let knownIds = new Set<string>();

    async function poll() {
      const { data } = await getMyNotifications();
      if (!active || !data) return;
      const nextIds = new Set(data.map((notification) => notification.id));

      if (initialized) {
        data
          .filter((notification) => !knownIds.has(notification.id))
          .reverse()
          .forEach((notification: NotificationRow) => {
            show({
              title: notification.title,
              message: notification.message || undefined,
              kind: (notification.kind as ToastKind) || "info",
              link: notification.link
                ? `/api/notifications/${encodeURIComponent(notification.id)}/open`
                : undefined,
            });
          });
      }

      knownIds = nextIds;
      initialized = true;
    }

    void poll();
    const timer = setInterval(() => { void poll(); }, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [show]);

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <div className="fixed top-20 left-4 z-[100] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)] pointer-events-none" dir="rtl">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onClose={() => setToasts(p => p.filter(x => x.id !== t.id))} />
        ))}
      </div>
    </Ctx.Provider>
  );
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const colors = {
    success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-500",
    error: "border-rose-500/40 bg-rose-500/10 text-rose-500",
    warning: "border-amber-500/40 bg-amber-500/10 text-amber-500",
    info: "border-brand-purple/40 bg-brand-purple/10 text-brand-purple",
    message: "border-brand-purple/40 bg-brand-purple/10 text-brand-purple",
  };
  return (
    <div className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-background/95 backdrop-blur-lg p-3 shadow-2xl animate-in slide-in-from-left ${colors[toast.kind]}`}
      style={{ animation: "slideIn 0.3s ease-out" }}>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold">{toast.title}</p>
        {toast.message && <p className="text-xs text-brand-silver mt-1 break-words">{toast.message}</p>}
        {toast.link && <a href={toast.link} className="text-xs font-medium text-brand-purple hover:underline mt-1 inline-block">فتح →</a>}
      </div>
      <button onClick={onClose} className="text-brand-silver hover:text-foreground shrink-0">×</button>
    </div>
  );
}
