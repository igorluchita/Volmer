import { AdminQuickStats } from "@/components/admin/AdminPanels";
import { VoucherStaffPortal } from "@/components/vouchers/VoucherStaffPortal";
import { getCurrentStaff } from "@/lib/admin/page-session";
import { staffCan } from "@/lib/admin/permissions";
import { AdminAccessNotice } from "@/components/admin/AdminPanels";

export default async function VolmerAdminVoucherValidationPage() {
  const user = await getCurrentStaff();
  if (!user || !staffCan(user.role, "vouchers.validate")) {
    return <AdminAccessNotice title="Validarea voucherelor" description="Validarea este disponibilă pentru SYSAdmin, Admin și Reception." />;
  }
  return <>
    <AdminQuickStats role={user?.role ?? "reception"} />
    <section className="admin-panel admin-voucher-panel"><div className="admin-panel-heading"><div><span className="admin-eyebrow">VOUCHERE · CONTROL INTERN</span><h1>Validare voucher</h1><p>Scanează sau caută un cod pentru validare; mai jos găsești registrul voucherelor generate și folosite.</p></div></div><VoucherStaffPortal /></section>
  </>;
}
