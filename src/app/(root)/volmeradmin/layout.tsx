import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AdminLoginPanel } from "@/components/admin/AdminLoginPanel";
import { AdminShell } from "@/components/admin/AdminShell";
import { readStaffSession, VOUCHER_STAFF_COOKIE, voucherStaffConfigured } from "@/lib/vouchers/staff-auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Command Center | Volmer",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default async function VolmerAdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const user = readStaffSession(cookieStore.get(VOUCHER_STAFF_COOKIE)?.value);
  if (!user) return <AdminLoginPanel configured={voucherStaffConfigured()} />;
  return <AdminShell user={user}>{children}</AdminShell>;
}
