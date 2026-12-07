import { redirect } from "next/navigation";

export default async function StudentTakeExamPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const [{ id }, { t }] = await Promise.all([params, searchParams]);
  const token = Array.isArray(t) ? t[0] : t;
  const query = token ? `?t=${encodeURIComponent(token)}` : "";

  redirect(`/exam/${encodeURIComponent(id)}${query}`);
}
