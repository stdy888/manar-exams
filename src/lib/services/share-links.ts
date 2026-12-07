import { createClient } from "@/lib/supabase/client";

export function generateToken(length = 12): string {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let token = "";
  for (let i = 0; i < length; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

export function buildShareUrl(examId: string, token: string | null): string {
  const base = typeof window !== "undefined" ? window.location.origin : "";
  if (!token) return `${base}/exam/${examId}`;
  return `${base}/exam/${examId}?t=${token}`;
}

export async function ensureShareToken(examId: string): Promise<string> {
  const supabase = createClient();
  const { data } = await supabase.from("exams").select("share_token").eq("id", examId).single();
  if (data?.share_token) return data.share_token;
  
  const token = generateToken();
  await supabase.from("exams").update({ share_token: token }).eq("id", examId);
  return token;
}

export async function regenerateShareToken(examId: string): Promise<string> {
  const supabase = createClient();
  const token = generateToken();
  await supabase.from("exams").update({ share_token: token }).eq("id", examId);
  return token;
}

export function generateAccessCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
