import { createClient } from "@/lib/supabase/client";

export interface LiveAttempt {
  id: string;
  student_name: string;
  status: string;
  started_at: string;
  submitted_at: string | null;
  expires_at: string | null;
  score: number | null;
  total_points: number | null;
  last_activity_at: string | null;
  answers_count: number;
  total_questions: number;
  remaining_seconds: number;
  is_online: boolean;
}

export interface MonitoringData {
  exam: any;
  attempts: LiveAttempt[];
  stats: {
    total: number;
    in_progress: number;
    submitted: number;
    offline: number;
    not_started: number;
  };
}

export async function getMonitoringData(examId: string): Promise<{ data: MonitoringData | null; error: string | null }> {
  const supabase = createClient();
  
  // جلب الاختبار
  const { data: exam, error: examErr } = await supabase
    .from("exams").select("*").eq("id", examId).single();
  if (examErr || !exam) return { data: null, error: examErr?.message || "الاختبار غير موجود" };

  // عدد الأسئلة
  const { count: qCount } = await supabase
    .from("questions").select("*", { count: "exact", head: true }).eq("exam_id", examId);

  // المحاولات
  const { data: attempts } = await supabase
    .from("exam_attempts").select("*").eq("exam_id", examId)
    .order("started_at", { ascending: false });
  
  const attemptList = attempts ?? [];
  const attemptIds = attemptList.map(a => a.id);
  
  // إجابات كل محاولة (مجمّعة)
  const answersMap: Record<string, number> = {};
  if (attemptIds.length > 0) {
    const { data: answers } = await supabase
      .from("student_answers").select("attempt_id")
      .in("attempt_id", attemptIds);
    for (const a of (answers ?? [])) {
      answersMap[a.attempt_id] = (answersMap[a.attempt_id] || 0) + 1;
    }
  }

  const now = Date.now();
  const liveAttempts: LiveAttempt[] = attemptList.map(a => {
    const remaining = a.expires_at ? Math.max(0, Math.floor((new Date(a.expires_at).getTime() - now) / 1000)) : 0;
    const lastActivity = a.last_activity_at || a.last_saved_at || a.started_at;
    const isOnline = a.status === "in_progress" && lastActivity 
      && (now - new Date(lastActivity).getTime()) < 60000; // آخر 60 ثانية
    
    return {
      id: a.id,
      student_name: a.student_name,
      status: a.status,
      started_at: a.started_at,
      submitted_at: a.submitted_at,
      expires_at: a.expires_at,
      score: a.score,
      total_points: a.total_points,
      last_activity_at: lastActivity,
      answers_count: answersMap[a.id] || 0,
      total_questions: qCount || 0,
      remaining_seconds: remaining,
      is_online: isOnline,
    };
  });

  const stats = {
    total: liveAttempts.length,
    in_progress: liveAttempts.filter(a => a.status === "in_progress").length,
    submitted: liveAttempts.filter(a => a.status === "submitted" || a.status === "graded").length,
    offline: liveAttempts.filter(a => a.status === "in_progress" && !a.is_online).length,
    not_started: Math.max(0, exam.max_attempts - liveAttempts.length),
  };

  return { data: { exam, attempts: liveAttempts, stats }, error: null };
}
