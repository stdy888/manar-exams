import { createClient } from "@/lib/supabase/client";

export type EventSeverity = "info" | "warning" | "critical";
export type EventType = 
  | "started" | "saved_answer" | "navigated" 
  | "focus_lost" | "focus_gained" | "visibility_hidden" | "visibility_visible"
  | "copy_attempt" | "paste_attempt" | "context_menu"
  | "offline" | "online" | "before_unload"
  | "submitted" | "auto_submitted" | "help_requested"
  | "teacher_extended" | "teacher_ended" | "teacher_retry" | "teacher_message";

export interface ExamEvent {
  id: string;
  attempt_id: string;
  event_type: EventType | string;
  event_data: any;
  severity: EventSeverity;
  created_at: string;
}

const SEVERITY_MAP: Record<string, EventSeverity> = {
  started: "info", saved_answer: "info", navigated: "info",
  focus_lost: "warning", focus_gained: "info",
  visibility_hidden: "warning", visibility_visible: "info",
  copy_attempt: "warning", paste_attempt: "critical", context_menu: "info",
  offline: "warning", online: "info", before_unload: "warning",
  submitted: "info", auto_submitted: "warning", help_requested: "warning",
  teacher_extended: "info", teacher_ended: "warning", teacher_retry: "warning", teacher_message: "info",
};

export function getSeverity(type: string): EventSeverity {
  return SEVERITY_MAP[type] || "info";
}

export async function getAttemptEvents(attemptId: string): Promise<ExamEvent[]> {
  const supabase = createClient();
  const { data } = await supabase.from("exam_events")
    .select("*").eq("attempt_id", attemptId)
    .order("created_at", { ascending: true });
  return (data ?? []) as ExamEvent[];
}

export async function getExamEventsAggregated(examId: string): Promise<Record<string, { total: number; warnings: number; criticals: number; last: string | null }>> {
  const supabase = createClient();
  const { data } = await supabase.from("exam_events")
    .select("attempt_id, severity, created_at").eq("exam_id", examId);
  
  const result: Record<string, { total: number; warnings: number; criticals: number; last: string | null }> = {};
  for (const e of (data ?? []) as any[]) {
    if (!result[e.attempt_id]) result[e.attempt_id] = { total: 0, warnings: 0, criticals: 0, last: null };
    result[e.attempt_id].total++;
    if (e.severity === "warning") result[e.attempt_id].warnings++;
    if (e.severity === "critical") result[e.attempt_id].criticals++;
    if (!result[e.attempt_id].last || new Date(e.created_at) > new Date(result[e.attempt_id].last!)) {
      result[e.attempt_id].last = e.created_at;
    }
  }
  return result;
}
