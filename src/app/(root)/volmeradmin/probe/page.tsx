import { AdminAccessNotice, AdminTrialsPanel } from "@/components/admin/AdminPanels";
import { staffCan } from "@/lib/admin/permissions";
import { getCurrentStaff } from "@/lib/admin/page-session";

export default async function VolmerAdminTrialsPage() {
  const staff = await getCurrentStaff();
  if (!staff || !staffCan(staff.role, "trials.view")) {
    return <AdminAccessNotice title="Aparate în probă" description="Această secțiune este disponibilă rolurilor Acustic, Admin și SYSAdmin." />;
  }
  return <AdminTrialsPanel />;
}
