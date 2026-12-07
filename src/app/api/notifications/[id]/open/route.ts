import { NextRequest, NextResponse } from "next/server";
import { getRequestAuth, privateJson } from "@/lib/server/request-auth";
import { createAdminClient } from "@/lib/supabase/admin";

type AdminClient = ReturnType<typeof createAdminClient>;

async function getAllowedPath(
  link: string | null,
  role: string,
  userId: string,
  origin: string,
  admin: AdminClient,
): Promise<string | null> {
  if (!link || !link.startsWith("/") || link.startsWith("//") || link.includes("\\")) return null;

  let target: URL;
  try {
    target = new URL(link, origin);
  } catch {
    return null;
  }

  if (target.origin !== origin || target.search || target.hash || target.pathname.includes("%")) return null;
  const pathname = target.pathname;

  if (role === "platform_admin" && /^\/admin(?:\/|$)/.test(pathname)) return pathname;
  if (role === "teacher") {
    const examMatch = pathname.match(/^\/teacher\/exams\/([^/]+)(?:\/|$)/);
    if (examMatch) {
      const { data: exam, error } = await admin.from("exams")
        .select("id")
        .eq("id", examMatch[1])
        .eq("teacher_id", userId)
        .maybeSingle();
      if (error || !exam) return null;

      const attemptMatch = pathname.match(/^\/teacher\/exams\/[^/]+\/attempts\/([^/]+)(?:\/|$)/);
      if (attemptMatch) {
        const { data: attempt, error: attemptError } = await admin.from("exam_attempts")
          .select("id")
          .eq("id", attemptMatch[1])
          .eq("exam_id", examMatch[1])
          .eq("teacher_id", userId)
          .maybeSingle();
        if (attemptError || !attempt) return null;
      }
      return pathname;
    }

    if (new Set([
      "/teacher/dashboard",
      "/teacher/notifications",
      "/teacher/messages",
      "/teacher/grading",
      "/teacher/results",
      "/teacher/students",
      "/teacher/groups",
      "/teacher/monitoring",
      "/teacher/settings",
      "/teacher/help",
    ]).has(pathname)) {
      return pathname;
    }
  }
  return null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { auth, response } = await getRequestAuth();
  if (response) return response;

  const { id } = await params;
  const { data: notification, error } = await auth.admin
    .from("notifications")
    .select("id, link")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (error) return privateJson({ error: "تعذر التحقق من الإشعار" }, { status: 500 });
  if (!notification) return privateJson({ error: "الإشعار غير موجود" }, { status: 404 });

  const path = await getAllowedPath(notification.link, auth.role, auth.user.id, request.nextUrl.origin, auth.admin);
  if (!path) return privateJson({ error: "لا تملك صلاحية فتح هذا الرابط" }, { status: 403 });

  const { error: updateError } = await auth.admin
    .from("notifications")
    .update({ read: true })
    .eq("id", id)
    .eq("user_id", auth.user.id);

  if (updateError) return privateJson({ error: "تعذر فتح الإشعار" }, { status: 500 });

  const redirectResponse = NextResponse.redirect(new URL(path, request.url), { status: 303 });
  redirectResponse.headers.set("Cache-Control", "private, no-store");
  return redirectResponse;
}
