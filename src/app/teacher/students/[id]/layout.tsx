import { requireOwnedTeacherStudent } from "@/lib/server/teacher-resource-access";

export default async function TeacherStudentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireOwnedTeacherStudent(id);
  return children;
}
