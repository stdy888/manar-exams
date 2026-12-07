import "server-only";
import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export interface RequestAuth {
  user: User;
  role: string;
  admin: ReturnType<typeof createAdminClient>;
}

export type RequestAuthResult =
  | { auth: RequestAuth; response: null }
  | { auth: null; response: NextResponse };

export async function getRequestAuth(
  allowedRoles?: readonly string[],
): Promise<RequestAuthResult> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      auth: null,
      response: NextResponse.json({ error: "غير مسجل" }, { status: 401 }),
    };
  }

  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return {
      auth: null,
      response: NextResponse.json({ error: "تعذر التحقق من صلاحيات الحساب" }, { status: 500 }),
    };
  }

  if (!profile || (allowedRoles && !allowedRoles.includes(profile.role))) {
    return {
      auth: null,
      response: NextResponse.json({ error: "صلاحيات غير كافية" }, { status: 403 }),
    };
  }

  return { auth: { user, role: profile.role, admin }, response: null };
}

export function privateJson(
  body: unknown,
  init?: ResponseInit,
): NextResponse {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
