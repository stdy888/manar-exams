import { requireOwnedTeacherGroup } from "@/lib/server/teacher-resource-access";

export default async function TeacherGroupLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireOwnedTeacherGroup(id);
  return children;
}
