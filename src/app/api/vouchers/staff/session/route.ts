import { NextResponse, type NextRequest } from "next/server";
import { readStaffSession, VOUCHER_STAFF_COOKIE, voucherStaffAccountConfigured } from "@/lib/vouchers/staff-auth";
import { voucherNoStoreHeaders } from "@/lib/vouchers/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!voucherStaffAccountConfigured()) return NextResponse.json({ configured: false, authenticated: false }, { status: 503, headers: voucherNoStoreHeaders });
  const session = readStaffSession(request.cookies.get(VOUCHER_STAFF_COOKIE)?.value);
  return NextResponse.json({ configured: true, authenticated: Boolean(session), username: session?.username ?? null, role: session?.role ?? null }, { headers: voucherNoStoreHeaders });
}
