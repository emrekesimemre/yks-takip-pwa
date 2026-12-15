import StudentDetailClient from "@/components/StudentDetailClient";

export default async function StudentPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { open } = await searchParams;
  return (
    <StudentDetailClient studentId={id} initialView={open === "scan" || open === "exams" ? open : "weekly"} />
  );
}
