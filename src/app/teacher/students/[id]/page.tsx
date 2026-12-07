"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, StatCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { createClient } from "@/lib/supabase/client";
import { IconArrowRight, IconCheckCircle, IconBarChart } from "@/components/ui/Icons";

function StudentDetailPageInner() {
  const params = useParams<{ id: string }>();
  const [student, setStudent] = useState<any>(null);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const [{ data: s }, { data: a }] = await Promise.all([
        supabase.from("students").select("*").eq("id", params.id).single(),
        supabase.from("exam_attempts").select("id, exam_id, student_name, status, score, total_points, submitted_at")
          .order("submitted_at", { ascending: false }).limit(50),
      ]);
      // فلترة المحاولات بالاسم (لأن student_id nullable)
      const sName = s?.full_name || "";
      const mine = (a ?? []).filter((x: any) => x.student_name === sName);
      setStudent(s);
      setAttempts(mine);
      setLoading(false);
    })();
  }, [params.id]);

  if (loading) return <div className="flex justify-center p-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>;
  if (!student) return <Card><p className="text-danger">الطالب غير موجود</p></Card>;

  const avg = attempts.length ? (attempts.reduce((s, a) => s + Number(a.score || 0), 0) / attempts.length).toFixed(1) : "0";

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/teacher/students" className="text-brand-silver hover:text-foreground"><IconArrowRight /></Link>
        <div>
          <h1 className="text-2xl font-bold">{student.full_name}</h1>
          <p className="text-sm text-brand-silver">{student.student_code} • {student.class_name || "بدون صف"}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="عدد المحاولات" value={attempts.length} icon={<IconCheckCircle />} />
        <StatCard label="متوسط الدرجات" value={avg} icon={<IconBarChart />} tone="success" />
        <StatCard label="أعلى درجة" value={attempts.length ? Math.max(...attempts.map(a => Number(a.score || 0))) : 0} icon={<IconBarChart />} tone="brand" />
      </div>

      <Card>
        <h2 className="font-semibold mb-3">سجل المحاولات</h2>
        {attempts.length === 0 ? (
          <p className="text-sm text-brand-silver text-center py-6">لا توجد محاولات مسجلة</p>
        ) : (
          <div className="space-y-2">
            {attempts.map(a => (
              <div key={a.id} className="rounded-lg border border-border p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{a.student_name}</p>
                  <p className="text-xs text-brand-silver">{a.submitted_at ? new Date(a.submitted_at).toLocaleString("ar") : "—"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="brand">{Number(a.score || 0)} / {Number(a.total_points || 0)}</Badge>
                  <Link href={`/teacher/exams/${a.exam_id}/attempts/${a.id}`}>
                    <button className="text-brand-purple text-sm hover:underline">عرض</button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function StudentDetailPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div>}>
      <StudentDetailPageInner />
    </Suspense>
  );
}
