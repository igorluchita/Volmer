import { AdminAccessNotice } from "@/components/admin/AdminPanels";
import { AdminSystemPanel } from "@/components/admin/AdminSystemPanel";
import { getCurrentStaff } from "@/lib/admin/page-session";
import { staffCan } from "@/lib/admin/permissions";

export default async function VolmerAdminSystemPage() {
  const staff = await getCurrentStaff();
  if (!staff || !staffCan(staff.role, "system.technical")) {
    return <AdminAccessNotice title="Starea sistemului" description="Diagnosticul tehnic este disponibil doar pentru SYSAdmin." />;
  }
  return <AdminSystemPanel />;
}
