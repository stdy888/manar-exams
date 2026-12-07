import { requireOwnedTeacherAttempt } from "@/lib/server/teacher-resource-access";

export default async function TeacherAttemptLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string; attemptId: string }>;
}) {
  const { id, attemptId } = await params;
  await requireOwnedTeacherAttempt(id, attemptId);
  return children;
}
