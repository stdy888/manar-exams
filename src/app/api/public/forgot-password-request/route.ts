import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const RATE_WINDOW_MS = 60 * 60 * 1000;
const EMAIL_LIMIT = 5;
const IP_LIMIT = 20;
const MAX_RATE_LIMIT_KEYS = 10_000;

interface RateLimitEntry {
  windowStartedAt: number;
  count: number;
}

const emailRateLimits = new Map<string, RateLimitEntry>();
const ipRateLimits = new Map<string, RateLimitEntry>();
let lastRateLimitCleanup = 0;

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const forwardedIps = forwardedFor?.split(",").map((value) => value.trim()).filter(Boolean);
  const proxyIp = forwardedIps?.[forwardedIps.length - 1];
  return proxyIp || request.headers.get("x-real-ip")?.trim() || "unknown";
}

function cleanupRateLimits(now: number) {
  if (now - lastRateLimitCleanup < 60_000) return;
  lastRateLimitCleanup = now;

  for (const [key, entry] of emailRateLimits) {
    if (now - entry.windowStartedAt >= RATE_WINDOW_MS) emailRateLimits.delete(key);
  }
  for (const [key, entry] of ipRateLimits) {
    if (now - entry.windowStartedAt >= RATE_WINDOW_MS) ipRateLimits.delete(key);
  }
}

function getCount(map: Map<string, RateLimitEntry>, key: string, now: number): number {
  const entry = map.get(key);
  if (!entry || now - entry.windowStartedAt >= RATE_WINDOW_MS) return 0;
  return entry.count;
}

function increment(map: Map<string, RateLimitEntry>, key: string, now: number) {
  const entry = map.get(key);
  if (!entry || now - entry.windowStartedAt >= RATE_WINDOW_MS) {
    map.set(key, { windowStartedAt: now, count: 1 });
    return;
  }
  entry.count += 1;
}

function consumeLimit(
  map: Map<string, RateLimitEntry>,
  key: string,
  limit: number,
  now: number,
): "allowed" | "limited" | "capacity" {
  if (getCount(map, key, now) >= limit) return "limited";
  const needsEntry = !map.has(key) ||
    now - (map.get(key)?.windowStartedAt ?? now) >= RATE_WINDOW_MS;
  if (needsEntry && map.size >= MAX_RATE_LIMIT_KEYS) return "capacity";
  increment(map, key, now);
  return "allowed";
}

function consumeIpRateLimit(ip: string): "allowed" | "limited" | "capacity" {
  const now = Date.now();
  cleanupRateLimits(now);
  return consumeLimit(ipRateLimits, ip, IP_LIMIT, now);
}

function consumeEmailRateLimit(email: string): "allowed" | "limited" | "capacity" {
  return consumeLimit(emailRateLimits, email, EMAIL_LIMIT, Date.now());
}

export async function POST(req: NextRequest) {
  try {
    const ipRateLimit = consumeIpRateLimit(getClientIp(req));
    if (ipRateLimit === "limited") {
      return NextResponse.json({ success: false, error: "تجاوزت عدد الطلبات المسموح؛ حاول بعد ساعة" }, { status: 429 });
    }
    if (ipRateLimit === "capacity") {
      return NextResponse.json({ success: false, error: "الخدمة مشغولة مؤقتًا؛ حاول لاحقًا" }, { status: 503 });
    }

    let body: { email?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ success: false, error: "بيانات الطلب غير صالحة" }, { status: 400 });
    }

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json({ success: false, error: "أدخل بريدًا إلكترونيًا صالحًا" }, { status: 400 });
    }

    const emailRateLimit = consumeEmailRateLimit(email);
    if (emailRateLimit === "limited") {
      return NextResponse.json({ success: false, error: "تجاوزت عدد الطلبات المسموح؛ حاول بعد ساعة" }, { status: 429 });
    }
    if (emailRateLimit === "capacity") {
      return NextResponse.json({ success: false, error: "الخدمة مشغولة مؤقتًا؛ حاول لاحقًا" }, { status: 503 });
    }

    const admin = createAdminClient();
    const { data: admins, error: adminsError } = await admin
      .from("profiles")
      .select("id")
      .eq("role", "platform_admin");
    if (adminsError) {
      console.error("Failed to load account administrators:", adminsError.code);
      return NextResponse.json({ success: false, error: "تعذر إرسال الطلب للإدارة" }, { status: 503 });
    }
    if (!admins?.length) {
      return NextResponse.json({ success: false, error: "لا يوجد مسؤول متاح لاستلام الطلب حاليًا" }, { status: 503 });
    }

    const notifications = admins.map(a => ({
      user_id: a.id,
      title: "طلب إعادة تعيين كلمة مرور",
      message: `المستخدم ${email} يطلب إعادة تعيين كلمة المرور`,
      kind: "warning",
      link: "/admin/users",
    }));

    const { error: insertError } = await admin.from("notifications").insert(notifications);
    if (insertError) {
      console.error("Failed to create password reset request notifications:", insertError.code);
      return NextResponse.json({
        success: false,
        error: "تعذر إرسال طلب إعادة تعيين كلمة المرور؛ حاول لاحقًا",
        details: { stage: "notification_insert", code: insertError.code || "unknown" },
      }, { status: 503 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch {
    return NextResponse.json({ success: false, error: "حدث خطأ أثناء معالجة الطلب" }, { status: 500 });
  }
}
