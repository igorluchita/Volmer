import { AdminClientsPanel } from "@/components/admin/AdminPanels";
import { getCurrentStaff } from "@/lib/admin/page-session";

export default async function VolmerAdminClientsPage() {
  const staff = await getCurrentStaff();
  return <AdminClientsPanel role={staff?.role ?? "reception"} />;
}
