import UgShell from "@/components/ug/UgShell";
import { requireRole } from "@/lib/require-role";

export default async function UgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("ug_student");
  return <UgShell initialUser={user}>{children}</UgShell>;
}
