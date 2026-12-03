import "server-only";

import { cookies } from "next/headers";
import { readStaffSession, VOUCHER_STAFF_COOKIE } from "@/lib/vouchers/staff-auth";

export async function getCurrentStaff() {
  const cookieStore = await cookies();
  return readStaffSession(cookieStore.get(VOUCHER_STAFF_COOKIE)?.value);
}
