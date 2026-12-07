"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-rose-500/15 text-3xl text-rose-500">!</div>
        <h2 className="text-xl font-bold">حدث خطأ</h2>
        <p className="mt-2 text-sm text-brand-silver">{error.message || "تعذر تحميل الصفحة"}</p>
        <Button onClick={reset} className="mt-5">إعادة المحاولة</Button>
      </div>
    </div>
  );
}
