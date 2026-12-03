import { NextResponse, type NextRequest } from "next/server";
import { takeRateLimit } from "@/lib/appointments/rate-limit";
import { isVoucherSameOrigin, readJsonObject, voucherNoStoreHeaders, voucherRequestIp } from "@/lib/vouchers/http";
import { getVoucherByCode } from "@/lib/vouchers/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isVoucherSameOrigin(request)) return NextResponse.json({ error: "invalid_request" }, { status: 403, headers: voucherNoStoreHeaders });
  if (!takeRateLimit(`voucher-public-check:${voucherRequestIp(request)}`, 20, 10 * 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: voucherNoStoreHeaders });
  }
  const body = await readJsonObject(request);
  if (!body || typeof body.code !== "string" || body.code.length > 40) return NextResponse.json({ error: "invalid_request" }, { status: 400, headers: voucherNoStoreHeaders });
  try {
    const voucher = await getVoucherByCode(body.code);
    if (!voucher) return NextResponse.json({ error: "not_found" }, { status: 404, headers: voucherNoStoreHeaders });
    return NextResponse.json({
      code: voucher.code,
      state: voucher.state,
      amountMdl: voucher.amountMdl,
      expiresOn: voucher.expiresOn,
    }, { headers: voucherNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: voucherNoStoreHeaders });
  }
}
