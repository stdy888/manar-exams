import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md text-center">
        <p className="text-6xl font-black text-brand-purple/30">404</p>
        <h2 className="text-xl font-bold mt-2">الصفحة غير موجودة</h2>
        <p className="mt-2 text-sm text-brand-silver">الرابط الذي تبحث عنه غير متوفر</p>
        <Link href="/teacher/dashboard"><Button className="mt-5">عودة للوحة التحكم</Button></Link>
      </div>
    </div>
  );
}
