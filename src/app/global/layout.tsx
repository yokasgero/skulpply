import GlobalShell from "@/components/global/GlobalShell";
import { requireRole } from "@/lib/require-role";

export default async function GlobalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRole("intl_student");
  return <GlobalShell>{children}</GlobalShell>;
}
