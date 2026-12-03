import { AdminDashboardPanel } from "@/components/admin/AdminPanels";
import { getCurrentStaff } from "@/lib/admin/page-session";

export default async function VolmerAdminDashboardPage() {
  const staff = await getCurrentStaff();
  return <AdminDashboardPanel role={staff?.role ?? "reception"} />;
}
