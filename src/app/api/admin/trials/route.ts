import { NextResponse, type NextRequest } from "next/server";
import { createTrial, listTrials, type AdminTrial } from "@/lib/admin/store";
import { adminNoStoreHeaders, isStaffMutationRequest, normalizeAdminLabel, normalizeAdminNotes, readAdminJson, requestHasPermission, requestStaff } from "@/lib/admin/http";
import { parseIsoDate } from "@/lib/appointments/availability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const validStatuses = new Set(["all", "active", "returned", "purchased", "cancelled"]);

export async function GET(request: NextRequest) {
  if (!requestStaff(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  if (!requestHasPermission(request, "trials.view")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  const requestedStatus = request.nextUrl.searchParams.get("status") ?? "all";
  const status = validStatuses.has(requestedStatus) ? requestedStatus as "all" | AdminTrial["status"] : "all";
  try {
    return NextResponse.json({ trials: await listTrials(status) }, { headers: adminNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}

export async function POST(request: NextRequest) {
  if (!isStaffMutationRequest(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  if (!requestHasPermission(request, "trials.manage")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  const body = await readAdminJson(request);
  const clientId = Number(body?.clientId);
  const deviceBrand = normalizeAdminLabel(body?.deviceBrand, 100);
  const deviceModel = normalizeAdminLabel(body?.deviceModel, 120);
  const serialNumber = body?.serialNumber === undefined || body.serialNumber === null || body.serialNumber === ""
    ? null
    : normalizeAdminLabel(body.serialNumber, 120);
  const startDate = typeof body?.startDate === "string" && parseIsoDate(body.startDate) ? body.startDate : null;
  const endDate = typeof body?.endDate === "string" && parseIsoDate(body.endDate) ? body.endDate : null;
  const notes = normalizeAdminNotes(body?.notes);
  const staff = requestStaff(request);
  if (!body || !Number.isSafeInteger(clientId) || clientId <= 0 || !deviceBrand || !deviceModel || serialNumber === undefined || !startDate || !endDate || endDate < startDate || notes === undefined || !staff) {
    return NextResponse.json({ error: "invalid_trial" }, { status: 400, headers: adminNoStoreHeaders });
  }
  try {
    const id = await createTrial({ clientId, deviceBrand, deviceModel, serialNumber, startDate, endDate, notes, createdBy: staff.username });
    return NextResponse.json({ ok: true, id }, { status: 201, headers: adminNoStoreHeaders });
  } catch (error) {
    const missingClient = Boolean(error && typeof error === "object" && "code" in error && (error as { code?: unknown }).code === "ER_NO_REFERENCED_ROW_2");
    return missingClient
      ? NextResponse.json({ error: "client_not_found" }, { status: 400, headers: adminNoStoreHeaders })
      : NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}
