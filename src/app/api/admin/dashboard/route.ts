import { NextResponse, type NextRequest } from "next/server";
import { getAdminDashboard } from "@/lib/admin/store";
import { adminNoStoreHeaders, requestStaff } from "@/lib/admin/http";
import { staffCan } from "@/lib/admin/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const staff = requestStaff(request);
  if (!staff) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  try {
    const dashboard = await getAdminDashboard();
    if (!staffCan(staff.role, "dashboard.full")) {
      const { trialsActive: _trialsActive, trialsDueSoon: _trialsDueSoon, trialAlerts: _trialAlerts, upcomingAppointments, ...summary } = dashboard;
      const receptionDashboard = { ...summary, upcomingAppointments: upcomingAppointments.map((item) => ({ ...item, internalNote: null })) };
      return NextResponse.json(receptionDashboard, { headers: adminNoStoreHeaders });
    }
    if (!staffCan(staff.role, "vouchers.validate")) {
      const { vouchersTotal: _vouchersTotal, vouchersValid: _vouchersValid, ...audiologyDashboard } = dashboard;
      return NextResponse.json(audiologyDashboard, { headers: adminNoStoreHeaders });
    }
    return NextResponse.json(dashboard, { headers: adminNoStoreHeaders });
  } catch {
    return NextResponse.json({ error: "admin_store_unavailable" }, { status: 503, headers: adminNoStoreHeaders });
  }
}
