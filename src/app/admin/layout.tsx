import AdminShell from "@/components/admin/AdminShell";
import { requireRole } from "@/lib/require-role";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("admin");
  return <AdminShell initialUser={user}>{children}</AdminShell>;
}
