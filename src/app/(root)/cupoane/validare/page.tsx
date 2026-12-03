import { VoucherStaffPortal } from "@/components/vouchers/VoucherStaffPortal";
import { getCurrentStaff } from "@/lib/admin/page-session";
import { staffCan } from "@/lib/admin/permissions";

export const metadata = {
  title: "Validare voucher | Volmer",
  robots: { index: false, follow: false, noarchive: true },
};

export default async function VoucherValidationPage() {
  const user = await getCurrentStaff();
  if (!user || !staffCan(user.role, "vouchers.validate")) {
    return <main className="voucher-page" lang="ro"><div className="voucher-shell">
      <section className="voucher-card">
        <h1>Validare voucher Volmer</h1>
        <p>Autentificați-vă pentru a verifica un voucher și a-l marca drept folosit.</p>
        <VoucherStaffPortal />
      </section>
    </div></main>;
  }
  return <main className="voucher-page" lang="ro"><div className="voucher-shell">
    <section className="voucher-card">
      <h1>Validare voucher Volmer</h1>
      <p>Scanați codul QR sau căutați codul voucherului pentru a-i verifica valabilitatea.</p>
      <VoucherStaffPortal />
    </section>
  </div></main>;
}
