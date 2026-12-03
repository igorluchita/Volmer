import { NextResponse, type NextRequest } from "next/server";
import { getClient, getClientHistory, updateClient } from "@/lib/admin/store";
import { adminNoStoreHeaders, isStaffMutationRequest, normalizeAdminEmail, normalizeAdminName, normalizeAdminNotes, normalizeAdminPhone, readAdminJson, requestStaff } from "@/lib/admin/http";
import { canViewClientNotes, staffCan } from "@/lib/admin/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ clientId: string }> }) {
  const staff = requestStaff(request);
  if (!staff) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  if (!staffCan(staff.role, "clients.view")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  const id = parseId((await params).clientId);
  if (!id) return NextResponse.json({ error: "not_found" }, { status: 404, headers: adminNoStoreHeaders });
  try {
    const client = await getClient(id);
    if (!client) return NextResponse.json({ error: "not_found" }, { status: 404, headers: adminNoStoreHeaders });
    const history = await getClientHistory(id, staff.role !== "reception");
    const visibleClient = canViewClientNotes(staff.role) ? client : { ...client, notes: null };
    const visibleAppointments = staff.role === "reception" ? history.appointments.map((item) => ({ ...item, internalNote: null })) : history.appointments;
    return NextResponse.json({ client: visibleClient, ...history, appointments: visibleAppointments }, { headers: adminNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ clientId: string }> }) {
  if (!isStaffMutationRequest(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  const staff = requestStaff(request);
  if (!staff || !staffCan(staff.role, "clients.manage")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  const id = parseId((await params).clientId);
  const body = await readAdminJson(request);
  const firstName = normalizeAdminName(body?.firstName, 80);
  const lastName = normalizeAdminName(body?.lastName, 120);
  const phone = normalizeAdminPhone(body?.phone);
  const email = normalizeAdminEmail(body?.email);
  const notes = canViewClientNotes(staff.role) ? normalizeAdminNotes(body?.notes) : null;
  const preferredLocale = body?.preferredLocale === "ru" ? "ru" : body?.preferredLocale === "ro" ? "ro" : null;
  if (!id) return NextResponse.json({ error: "not_found" }, { status: 404, headers: adminNoStoreHeaders });
  if (!body || !firstName || !lastName || !phone || email === undefined || (canViewClientNotes(staff.role) && notes === undefined) || !preferredLocale) {
    return NextResponse.json({ error: "invalid_client" }, { status: 400, headers: adminNoStoreHeaders });
  }
  try {
    const existing = canViewClientNotes(staff.role) ? null : await getClient(id);
    if (!canViewClientNotes(staff.role) && !existing) return NextResponse.json({ error: "not_found" }, { status: 404, headers: adminNoStoreHeaders });
    const updated = await updateClient(id, { firstName, lastName, phone, email, preferredLocale, notes: canViewClientNotes(staff.role) ? notes ?? null : existing?.notes ?? null });
    return updated
      ? NextResponse.json({ ok: true }, { headers: adminNoStoreHeaders })
      : NextResponse.json({ error: "not_found" }, { status: 404, headers: adminNoStoreHeaders });
  } catch (error) {
    const duplicate = Boolean(error && typeof error === "object" && "code" in error && (error as { code?: unknown }).code === "ER_DUP_ENTRY");
    return duplicate
      ? NextResponse.json({ error: "client_exists" }, { status: 409, headers: adminNoStoreHeaders })
      : NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}

function parseId(value: string): number | null {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
