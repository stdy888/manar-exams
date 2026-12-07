import { requireOwnedTeacherExam } from "@/lib/server/teacher-resource-access";

export default async function TeacherExamLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireOwnedTeacherExam(id);
  return children;
}
