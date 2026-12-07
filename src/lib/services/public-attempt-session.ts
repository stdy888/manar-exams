import "server-only";
import { createHash, randomBytes } from "crypto";
import type { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

function cookieName(attemptId: string) {
  const suffix = createHash("sha256").update(attemptId).digest("hex").slice(0, 32);
  return `manar_attempt_${suffix}`;
}

export function createAttemptSessionToken() {
  return randomBytes(32).toString("hex");
}

export function hashAttemptSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hasAttemptSession(request: NextRequest, attemptId: string) {
  const token = request.cookies.get(cookieName(attemptId))?.value;
  if (!token) return false;

  const { data, error } = await createAdminClient()
    .from("attempt_sessions")
    .select("id")
    .eq("attempt_id", attemptId)
    .eq("session_token_hash", hashAttemptSessionToken(token))
    .is("revoked_at", null)
    .maybeSingle();

  if (error) throw new Error(`Unable to verify attempt session: ${error.message}`);
  return Boolean(data);
}

export function setAttemptSessionCookie(
  response: NextResponse,
  attemptId: string,
  token: string,
  expiresAt: string,
) {
  response.cookies.set(cookieName(attemptId), token, {
    expires: new Date(expiresAt),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/public",
  });
}

export function clearAttemptSessionCookie(response: NextResponse, attemptId: string) {
  response.cookies.set(cookieName(attemptId), "", {
    expires: new Date(0),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/public",
  });
}
