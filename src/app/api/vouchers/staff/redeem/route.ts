import { NextResponse, type NextRequest } from "next/server";
import { takeRateLimit } from "@/lib/appointments/rate-limit";
import { isVoucherSameOrigin, readJsonObject, voucherNoStoreHeaders, voucherRequestIp } from "@/lib/vouchers/http";
import { readStaffSession, VOUCHER_STAFF_COOKIE } from "@/lib/vouchers/staff-auth";
import { staffCan } from "@/lib/admin/permissions";
import { redeemVoucher } from "@/lib/vouchers/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isVoucherSameOrigin(request)) return NextResponse.json({ error: "invalid_request" }, { status: 403, headers: voucherNoStoreHeaders });
  const staffSession = readStaffSession(request.cookies.get(VOUCHER_STAFF_COOKIE)?.value);
  if (!staffSession) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: voucherNoStoreHeaders });
  if (!staffCan(staffSession.role, "vouchers.validate")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: voucherNoStoreHeaders });
  if (!takeRateLimit(`voucher-redeem:${voucherRequestIp(request)}`, 30, 10 * 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: voucherNoStoreHeaders });
  }
  const body = await readJsonObject(request);
  if (!body || typeof body.code !== "string" || body.code.length > 40) return NextResponse.json({ error: "invalid_request" }, { status: 400, headers: voucherNoStoreHeaders });
  try {
    const { voucher, redeemed } = await redeemVoucher(body.code, staffSession.username);
    if (!voucher) return NextResponse.json({ error: "not_found" }, { status: 404, headers: voucherNoStoreHeaders });
    if (!redeemed) return NextResponse.json({ error: voucher.state, voucher }, { status: 409, headers: voucherNoStoreHeaders });
    return NextResponse.json({ voucher }, { headers: voucherNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: voucherNoStoreHeaders });
  }
}
