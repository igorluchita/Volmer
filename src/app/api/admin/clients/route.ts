import { NextResponse, type NextRequest } from "next/server";
import { createClient, listClients } from "@/lib/admin/store";
import { adminNoStoreHeaders, isStaffMutationRequest, normalizeAdminEmail, normalizeAdminName, normalizeAdminNotes, normalizeAdminPhone, readAdminJson, requestStaff } from "@/lib/admin/http";
import { canViewClientNotes, staffCan } from "@/lib/admin/permissions";
import type { ClientCategory } from "@/lib/admin/client-domain";
import { takeRateLimit } from "@/lib/appointments/rate-limit";
import { voucherRequestIp } from "@/lib/vouchers/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const staff = requestStaff(request);
  if (!staff) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  if (!staffCan(staff.role, "clients.view")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  const requestedCategory = request.nextUrl.searchParams.get("category") ?? "all";
  const category = ["all", "consulted", "fitted", "unconsulted"].includes(requestedCategory) ? requestedCategory as ClientCategory | "all" : "all";
  try {
    const result = await listClients(request.nextUrl.searchParams.get("q") ?? "", category);
    const clients = canViewClientNotes(staff.role) ? result.clients : result.clients.map((client) => ({ ...client, notes: null }));
    return NextResponse.json({ ...result, clients }, { headers: adminNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}

export async function POST(request: NextRequest) {
  if (!isStaffMutationRequest(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  const staff = requestStaff(request);
  if (!staff || !staffCan(staff.role, "clients.manage")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  if (!takeRateLimit(`admin-client-create:${voucherRequestIp(request)}`, 40, 10 * 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: adminNoStoreHeaders });
  }
  const body = await readAdminJson(request);
  const firstName = normalizeAdminName(body?.firstName, 80);
  const lastName = normalizeAdminName(body?.lastName, 120);
  const phone = normalizeAdminPhone(body?.phone);
  const email = normalizeAdminEmail(body?.email);
  const notes = canViewClientNotes(staff.role) ? normalizeAdminNotes(body?.notes) : null;
  const preferredLocale = body?.preferredLocale === "ru" ? "ru" : body?.preferredLocale === "ro" ? "ro" : null;
  if (!body || !firstName || !lastName || !phone || email === undefined || notes === undefined || !preferredLocale) {
    return NextResponse.json({ error: "invalid_client" }, { status: 400, headers: adminNoStoreHeaders });
  }
  try {
    const id = await createClient({ firstName, lastName, phone, email, preferredLocale, notes });
    return NextResponse.json({ ok: true, id }, { status: 201, headers: adminNoStoreHeaders });
  } catch (error) {
    if (isDuplicate(error)) return NextResponse.json({ error: "client_exists" }, { status: 409, headers: adminNoStoreHeaders });
    return NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}

function isDuplicate(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && (error as { code?: unknown }).code === "ER_DUP_ENTRY");
}
