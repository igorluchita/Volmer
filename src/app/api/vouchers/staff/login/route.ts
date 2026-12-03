import { NextResponse, type NextRequest } from "next/server";
import { takeRateLimit } from "@/lib/appointments/rate-limit";
import { createStaffSession, VOUCHER_STAFF_COOKIE, verifyStaffCredentials, voucherStaffConfigured } from "@/lib/vouchers/staff-auth";
import { isVoucherSameOrigin, readJsonObject, voucherNoStoreHeaders, voucherRequestIp } from "@/lib/vouchers/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isVoucherSameOrigin(request)) return NextResponse.json({ error: "invalid_request" }, { status: 403, headers: voucherNoStoreHeaders });
  if (!takeRateLimit(`voucher-login:${voucherRequestIp(request)}`, 8, 15 * 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: voucherNoStoreHeaders });
  }
  if (!voucherStaffConfigured()) return NextResponse.json({ error: "staff_auth_unconfigured" }, { status: 503, headers: voucherNoStoreHeaders });
  const body = await readJsonObject(request);
  if (!body || typeof body.username !== "string" || typeof body.password !== "string" || body.username.length > 120 || body.password.length > 512) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 400, headers: voucherNoStoreHeaders });
  }
  const identity = verifyStaffCredentials(body.username, body.password);
  if (!identity) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401, headers: voucherNoStoreHeaders });
  }
  const session = createStaffSession(identity);
  const response = NextResponse.json({ ok: true, username: identity.username, role: identity.role }, { headers: voucherNoStoreHeaders });
  response.cookies.set(VOUCHER_STAFF_COOKIE, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: session.maxAge,
  });
  return response;
}
