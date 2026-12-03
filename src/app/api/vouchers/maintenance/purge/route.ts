import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { purgeVoucherDataIfRetentionEnded, VOUCHER_DATA_DELETE_AFTER } from "@/lib/vouchers/store";
import { voucherNoStoreHeaders } from "@/lib/vouchers/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const expected = process.env.VOUCHER_RETENTION_PURGE_SECRET ?? "";
  if (expected.length < 32) {
    return NextResponse.json({ error: "purge_not_configured" }, { status: 503, headers: voucherNoStoreHeaders });
  }

  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  if (expectedBytes.length !== suppliedBytes.length || !timingSafeEqual(expectedBytes, suppliedBytes)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: voucherNoStoreHeaders });
  }

  try {
    const deleted = await purgeVoucherDataIfRetentionEnded();
    return NextResponse.json({ ok: true, deleted, deleteAfter: VOUCHER_DATA_DELETE_AFTER }, { headers: voucherNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503, headers: voucherNoStoreHeaders });
  }
}
