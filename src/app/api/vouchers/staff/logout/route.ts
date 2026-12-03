import { NextResponse, type NextRequest } from "next/server";
import { isVoucherSameOrigin, voucherNoStoreHeaders } from "@/lib/vouchers/http";
import { VOUCHER_STAFF_COOKIE } from "@/lib/vouchers/staff-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isVoucherSameOrigin(request)) return NextResponse.json({ error: "invalid_request" }, { status: 403, headers: voucherNoStoreHeaders });
  const response = NextResponse.json({ ok: true }, { headers: voucherNoStoreHeaders });
  response.cookies.set(VOUCHER_STAFF_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
