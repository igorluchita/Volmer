import { proxyDjangoApi } from "@/lib/admin/django-proxy";
import type { DjangoProxyMethod } from "@/lib/admin/django-proxy-policy";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(request: NextRequest, context: RouteContext, method: DjangoProxyMethod) {
  const { path } = await context.params;
  return proxyDjangoApi(request, path, method);
}

export function GET(request: NextRequest, context: RouteContext) { return handle(request, context, "GET"); }
export function POST(request: NextRequest, context: RouteContext) { return handle(request, context, "POST"); }
export function PATCH(request: NextRequest, context: RouteContext) { return handle(request, context, "PATCH"); }
