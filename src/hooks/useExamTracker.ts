"use client";
import { useEffect, useRef } from "react";

export function useExamTracker(attemptId: string | null, enabled: boolean = true) {
  const lastEventRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!attemptId || !enabled) return;

    async function sendEvent(event_type: string, data: any = {}) {
      // منع التكرار السريع (نفس الحدث في غضون 2 ثانية)
      const now = Date.now();
      const key = `${event_type}`;
      if (lastEventRef.current[key] && now - lastEventRef.current[key] < 2000) return;
      lastEventRef.current[key] = now;

      try {
        await fetch(`/api/public/attempt/${attemptId}/event`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event_type, event_data: data }),
          keepalive: true,
        });
      } catch {}
    }

    // 1. focus/blur
    const onBlur = () => sendEvent("focus_lost");
    const onFocus = () => sendEvent("focus_gained");
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);

    // 2. visibility
    const onVisChange = () => {
      sendEvent(document.hidden ? "visibility_hidden" : "visibility_visible", {
        hidden_at: new Date().toISOString(),
      });
    };
    document.addEventListener("visibilitychange", onVisChange);

    // 3. copy/paste
    const onCopy = () => sendEvent("copy_attempt");
    const onPaste = () => sendEvent("paste_attempt");
    const onContextMenu = () => sendEvent("context_menu");
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onContextMenu);

    // 4. online/offline
    const onOnline = () => sendEvent("online");
    const onOffline = () => sendEvent("offline");
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    // 5. before unload
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      sendEvent("before_unload");
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisChange);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [attemptId, enabled]);
}
