import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-border bg-surface/50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex flex-wrap justify-center gap-4 text-xs text-brand-silver">
            <a href="https://wa.me/967782136260" target="_blank" rel="noopener noreferrer" className="hover:text-brand-purple">واتساب</a>
            <a href="tel:+967782136260" className="hover:text-brand-purple">+967782136260</a>
            <a href="https://t.me/mooo00od" target="_blank" rel="noopener noreferrer" className="hover:text-brand-purple">تيليجرام @mooo00od</a>
            <Link href="/feedback" className="hover:text-brand-purple">رأيك يهمنا</Link>
            <Link href="/privacy" className="hover:text-brand-purple">سياسة الخصوصية</Link>
          </div>
          <p className="text-xs text-brand-silver">
            © {new Date().getFullYear()} جميع الحقوق محفوظة لمنصة منار البيانات التعليمية | MANAR DATA
          </p>
          <p className="text-xs font-medium text-foreground">م/ عبدالعزيز القهالي</p>
        </div>
      </div>
    </footer>
  );
}
