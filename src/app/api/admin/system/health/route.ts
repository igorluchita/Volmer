import { NextResponse, type NextRequest } from "next/server";
import { adminNoStoreHeaders, requestStaff } from "@/lib/admin/http";
import { staffCan } from "@/lib/admin/permissions";
import { getAdminSystemHealth } from "@/lib/admin/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const staff = requestStaff(request);
  if (!staff) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: adminNoStoreHeaders });
  if (!staffCan(staff.role, "system.technical")) return NextResponse.json({ error: "forbidden" }, { status: 403, headers: adminNoStoreHeaders });
  return NextResponse.json(await getAdminSystemHealth(), { headers: adminNoStoreHeaders });
}
