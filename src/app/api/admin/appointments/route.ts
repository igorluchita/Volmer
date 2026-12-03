import { NextResponse, type NextRequest } from "next/server";
import { listAppointments, setAppointmentStatus } from "@/lib/admin/store";
import { adminNoStoreHeaders, isStaffMutationRequest, readAdminJson, requestHasPermission, requestStaff } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const staff = requestStaff(request);
  if (!staff) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  if (!requestHasPermission(request, "appointments.view")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  try {
    const appointments = await listAppointments();
    const visibleAppointments = staff.role === "reception" ? appointments.map((item) => ({ ...item, internalNote: null })) : appointments;
    return NextResponse.json({ appointments: visibleAppointments }, { headers: adminNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isStaffMutationRequest(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  if (!requestHasPermission(request, "appointments.update")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  const body = await readAdminJson(request);
  const id = Number(body?.id);
  const status = body?.status;
  if (!Number.isSafeInteger(id) || id <= 0 || (status !== "completed" && status !== "no_show")) {
    return NextResponse.json({ error: "invalid_appointment_update" }, { status: 400, headers: adminNoStoreHeaders });
  }
  try {
    const updated = await setAppointmentStatus(id, status);
    return updated
      ? NextResponse.json({ ok: true }, { headers: adminNoStoreHeaders })
      : NextResponse.json({ error: "appointment_not_open" }, { status: 409, headers: adminNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}
