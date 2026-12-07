"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  getTeacherRequests,
  updateAccountRequest,
  type TeacherRequestRow,
} from "@/lib/services/admin-requests";

type RequestTab = "all" | "pending" | "reviewing" | "approved" | "rejected";

const TABS: { id: RequestTab; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "pending", label: "جديدة" },
  { id: "reviewing", label: "قيد المراجعة" },
  { id: "approved", label: "مقبولة" },
  { id: "rejected", label: "مرفوضة" },
];

const STATUS_LABELS: Record<string, string> = {
  pending: "جديد",
  reviewing: "قيد المراجعة",
  processing: "جاري إنشاء الحساب",
  approved: "تمت الموافقة",
  rejected: "مرفوض",
};

const WHATSAPP_LABELS: Record<string, string> = {
  not_sent: "لم تُرسل",
  not_configured: "غير مُعدّ",
  failed: "فشل الإرسال",
  sending: "قيد الإرسال",
  unknown: "نتيجة الإرسال غير مؤكدة؛ لا تعاود الإرسال",
  status_unavailable: "تعذر حفظ حالة الإرسال",
  sent_status_unavailable: "أُرسلت وفق المزود لكن تعذر حفظ حالة الإرسال",
  sent: "أكد مزود واتساب قبول الرسالة",
};

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<TeacherRequestRow[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<RequestTab>("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    const result = await getTeacherRequests();
    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    const data = result.data ?? [];
    setRequests(data);
    setNotes((previous) => Object.fromEntries(data.map((request) => [
      request.id,
      previous[request.id] ?? request.admin_note ?? "",
    ])));
    setError("");
  }

  useEffect(() => {
    let active = true;
    getTeacherRequests().then((result) => {
      if (!active) return;
      if (result.error) {
        setError(result.error);
      } else {
        const data = result.data ?? [];
        setRequests(data);
        setNotes(Object.fromEntries(data.map((request) => [request.id, request.admin_note ?? ""])));
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => requests.filter((request) =>
    tab === "all" ? true : tab === "reviewing"
      ? request.review_status === "reviewing" || request.review_status === "processing"
      : request.review_status === tab,
  ), [requests, tab]);

  async function update(
    request: TeacherRequestRow,
    action: "review" | "approve" | "reject" | "note" | "retry_whatsapp",
  ) {
    setError("");
    setNotice("");
    if (action === "approve" && !window.confirm(`قبول طلب ${request.full_name} وإنشاء حساب مدرس له؟`)) return;
    if (action === "reject" && !window.confirm(`رفض طلب ${request.full_name}؟ لن يُنشأ له حساب.`)) return;

    setBusyId(request.id);
    const result = await updateAccountRequest(request.id, action, notes[request.id] || "");
    setBusyId("");
    if (result.error) {
      setError(result.error);
      return;
    }

    if (action === "approve") {
      const approval = result.data;
      setNotice([
        approval?.approved_now
          ? "تمت الموافقة وإنشاء الحساب."
          : "الطلب معتمد مسبقًا؛ لم يُنشأ حساب مكرر.",
        approval?.whatsapp?.message,
        ...(approval?.next_steps ?? []),
      ].filter(Boolean).join(" "));
    } else if (action === "retry_whatsapp") {
      setNotice(result.data?.whatsappStatus === "sent"
        ? "أكد مزود واتساب قبول الرسالة."
        : result.data?.whatsappStatus === "sent_status_unavailable"
          ? "أكد المزود الإرسال لكن تعذر حفظ الحالة؛ لا تعاود الإرسال."
          : result.data?.whatsappStatus === "status_unavailable"
            ? "تعذر حفظ حالة الإرسال؛ راجع الطلب قبل إعادة الإرسال."
          : result.data?.whatsappStatus === "not_configured"
            ? "تكامل واتساب غير مُعدّ."
            : result.data?.whatsappStatus === "unknown"
              ? "حالة التسليم غير مؤكدة؛ لم تتم إعادة الإرسال لتجنب التكرار."
            : "لم يؤكد مزود واتساب الإرسال.");
    } else {
      setNotice(action === "reject" ? "تم رفض الطلب؛ لم يُنشأ حساب." : "تم تحديث الطلب.");
    }

    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">طلبات إنشاء الحسابات</h1>
        <p className="text-sm text-brand-silver">لا يُنشأ حساب دخول إلا بعد اعتماد الطلب من المالك.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <Button key={item.id} variant={tab === item.id ? "primary" : "secondary"} size="sm"
            onClick={() => setTab(item.id)}>
            {item.label}{item.id === "all" ? ` (${requests.length})` : ""}
          </Button>
        ))}
      </div>

      {error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">{notice}</p>}

      {loading ? (
        <Card><div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-purple border-t-transparent" /></div></Card>
      ) : filtered.length === 0 ? (
        <Card><p className="py-12 text-center text-sm text-brand-silver">لا توجد طلبات في هذا القسم.</p></Card>
      ) : filtered.map((request) => {
        const status = request.review_status;
        const badgeTone = status === "approved" ? "success" : status === "rejected" ? "danger" : "warning";
        const canProcess = status === "pending" || status === "reviewing" || status === "processing";
        return (
          <Card key={request.id} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{request.full_name}</h2>
                <p className="text-sm text-brand-silver">{request.email}</p>
                <p className="text-sm text-brand-silver" dir="ltr">{request.phone || "لا يوجد رقم واتساب"}</p>
              </div>
              <Badge tone={badgeTone}>{STATUS_LABELS[status] || status}</Badge>
            </div>

            <div className="grid gap-2 text-xs text-brand-silver sm:grid-cols-2">
              <p>تاريخ التقديم: {new Date(request.created_at).toLocaleString("ar")}</p>
              <p>آخر معالجة: {request.reviewed_at ? new Date(request.reviewed_at).toLocaleString("ar") : "لم تتم المراجعة"}</p>
              {request.review_status === "approved" && (
                <p className="sm:col-span-2">
                  واتساب: {WHATSAPP_LABELS[request.whatsapp_status] || request.whatsapp_status}
                  {request.whatsapp_message_id ? ` — رقم الرسالة: ${request.whatsapp_message_id}` : ""}
                </p>
              )}
            </div>

            <label className="block text-sm">
              <span className="mb-1 block font-medium">ملاحظة إدارية / سبب الرفض</span>
              <textarea
                className="min-h-20 w-full rounded-xl border border-border bg-surface-raised p-3 text-sm"
                maxLength={2000}
                value={notes[request.id] ?? ""}
                onChange={(event) => setNotes((previous) => ({ ...previous, [request.id]: event.target.value }))}
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" loading={busyId === request.id}
                onClick={() => update(request, "note")}>حفظ الملاحظة</Button>
              {canProcess && (
                <>
                  <Button size="sm" variant="secondary" loading={busyId === request.id}
                    onClick={() => update(request, "review")}>قيد المراجعة</Button>
                  <Button size="sm" loading={busyId === request.id}
                    onClick={() => update(request, "approve")}>قبول وإنشاء الحساب</Button>
                  <Button size="sm" variant="secondary" loading={busyId === request.id}
                    onClick={() => update(request, "reject")}>رفض الطلب</Button>
                </>
              )}
              {request.review_status === "approved" &&
                (request.whatsapp_status === "failed" || request.whatsapp_status === "not_configured") && (
                  <Button size="sm" variant="secondary" loading={busyId === request.id}
                    onClick={() => update(request, "retry_whatsapp")}>إعادة إرسال رابط الإعداد</Button>
                )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
