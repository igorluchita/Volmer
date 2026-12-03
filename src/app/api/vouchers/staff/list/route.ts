import { NextResponse, type NextRequest } from "next/server";
import { takeRateLimit } from "@/lib/appointments/rate-limit";
import { isVoucherSameOrigin, readJsonObject, voucherNoStoreHeaders, voucherRequestIp } from "@/lib/vouchers/http";
import { readStaffSession, VOUCHER_STAFF_COOKIE } from "@/lib/vouchers/staff-auth";
import { staffCan } from "@/lib/admin/permissions";
import { listVouchers, type VoucherListState } from "@/lib/vouchers/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATES = new Set<VoucherListState>(["all", "pending", "valid", "redeemed", "expired", "cancelled"]);
const PAGE_SIZE = 25;

export async function POST(request: NextRequest) {
  if (!isVoucherSameOrigin(request)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 403, headers: voucherNoStoreHeaders });
  }
  const session = readStaffSession(request.cookies.get(VOUCHER_STAFF_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: voucherNoStoreHeaders });
  if (!staffCan(session.role, "vouchers.validate")) {
    return NextResponse.json({ error: "forbidden" }, { status: 403, headers: voucherNoStoreHeaders });
  }
  if (!takeRateLimit(`voucher-staff-list:${voucherRequestIp(request)}`, 90, 10 * 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: voucherNoStoreHeaders });
  }
  const body = await readJsonObject(request);
  const page = body?.page ?? 1;
  const state = body?.state ?? "all";
  if (typeof page !== "number" || !Number.isSafeInteger(page) || page < 1 || page > 1_000_000 || typeof state !== "string" || !STATES.has(state as VoucherListState)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400, headers: voucherNoStoreHeaders });
  }
  try {
    const result = await listVouchers({ page, pageSize: PAGE_SIZE, state: state as VoucherListState });
    return NextResponse.json(result, { headers: voucherNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: voucherNoStoreHeaders });
  }
}
