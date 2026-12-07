import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSeverity } from "@/lib/services/exam-events";
import { hasAttemptSession } from "@/lib/services/public-attempt-session";

// Rate limiting بسيط (في الذاكرة)
const RATE_LIMIT: Record<string, { count: number; resetAt: number }> = {};
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;

function checkRate(ip: string): boolean {
  const now = Date.now();
  const entry = RATE_LIMIT[ip];
  if (!entry || now > entry.resetAt) {
    RATE_LIMIT[ip] = { count: 1, resetAt: now + WINDOW_MS };
    return true;
  }
  if (entry.count >= MAX_PER_WINDOW) return false;
  entry.count++;
  return true;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    if (!checkRate(ip)) return NextResponse.json({ error: "too many requests" }, { status: 429 });

    const body = await req.json();
    const { event_type, event_data } = body;
    if (!event_type) return NextResponse.json({ error: "event_type required" }, { status: 400 });

    const supabase = createAdminClient();
    const { data: attempt } = await supabase.from("exam_attempts")
      .select("id, exam_id, teacher_id, status").eq("id", id).single();
    if (!attempt) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (!await hasAttemptSession(req, id))
      return NextResponse.json({ error: "not found" }, { status: 404 });
    if (attempt.status !== "in_progress")
      return NextResponse.json({ error: "attempt is not active" }, { status: 400 });

    await supabase.from("exam_events").insert({
      attempt_id: id,
      exam_id: attempt.exam_id,
      teacher_id: attempt.teacher_id,
      event_type,
      event_data: event_data || {},
      severity: getSeverity(event_type),
    });

    // تحديث last_activity
    await supabase.from("exam_attempts")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", id);

    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
