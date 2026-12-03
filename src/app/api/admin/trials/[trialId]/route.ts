import { NextResponse, type NextRequest } from "next/server";
import { updateTrial, type AdminTrial } from "@/lib/admin/store";
import { adminNoStoreHeaders, isStaffMutationRequest, normalizeAdminNotes, readAdminJson, requestHasPermission } from "@/lib/admin/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const statuses = new Set(["active", "returned", "purchased", "cancelled"]);

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ trialId: string }> }) {
  if (!isStaffMutationRequest(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  if (!requestHasPermission(request, "trials.manage")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  const id = Number((await params).trialId);
  const body = await readAdminJson(request);
  const status = typeof body?.status === "string" && statuses.has(body.status) ? body.status as AdminTrial["status"] : null;
  const notes = normalizeAdminNotes(body?.notes);
  if (!Number.isSafeInteger(id) || id <= 0 || !body || !status || notes === undefined) {
    return NextResponse.json({ error: "invalid_trial_update" }, { status: 400, headers: adminNoStoreHeaders });
  }
  try {
    const updated = await updateTrial(id, { status, notes });
    return updated
      ? NextResponse.json({ ok: true }, { headers: adminNoStoreHeaders })
      : NextResponse.json({ error: "not_found" }, { status: 404, headers: adminNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}
