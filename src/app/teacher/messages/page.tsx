"use client";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { getSentMessages } from "@/lib/services/messages";

type SentMessage = Awaited<ReturnType<typeof getSentMessages>>[number];

export default function TeacherMessagesPage() {
  const [sent, setSent] = useState<SentMessage[]>([]);

  useEffect(() => {
    (async () => {
      const m = await getSentMessages();
      setSent(m);
    })();
  }, []);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">الرسائل للطلاب</h1>
        <p className="text-sm text-brand-silver">الرسائل داخل المنصة للطلاب غير متاحة حتى توفير حسابات طلاب منفصلة.</p>
      </div>

      <Card>
        <h2 className="mb-4 font-semibold">رسائلك المُرسلة</h2>
        {sent.length === 0 ? (
          <p className="text-sm text-brand-silver text-center py-6">لم ترسل رسائل بعد.</p>
        ) : (
          <div className="space-y-2">
            {sent.map(s => (
              <div key={s.id} className="rounded-lg border border-border p-3">
                <p className="font-medium text-sm">{s.title}</p>
                <p className="text-xs text-brand-silver mt-1">{s.message}</p>
                <p className="text-xs text-brand-silver mt-1">{new Date(s.created_at).toLocaleString("ar")}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
