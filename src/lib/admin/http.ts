import "server-only";

import type { NextRequest } from "next/server";
import { staffCan, type StaffPermission } from "@/lib/admin/permissions";
import { readStaffSession, VOUCHER_STAFF_COOKIE } from "@/lib/vouchers/staff-auth";
import { isVoucherSameOrigin, voucherNoStoreHeaders } from "@/lib/vouchers/http";

export const adminNoStoreHeaders = voucherNoStoreHeaders;

export function requestStaff(request: NextRequest) {
  return readStaffSession(request.cookies.get(VOUCHER_STAFF_COOKIE)?.value);
}

export function isStaffMutationRequest(request: NextRequest): boolean {
  return isVoucherSameOrigin(request) && requestStaff(request) !== null;
}

export function requestHasPermission(request: NextRequest, permission: StaffPermission): boolean {
  const staff = requestStaff(request);
  return Boolean(staff && staffCan(staff.role, permission));
}

export async function readAdminJson(request: Request, maxBytes = 12_000): Promise<Record<string, unknown> | null> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  if (Number(request.headers.get("content-length") || 0) > maxBytes) return null;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > maxBytes) return null;
    const parsed: unknown = JSON.parse(body);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

export function normalizeAdminName(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length > 0 && cleaned.length <= maxLength && /^[\p{L}\p{M} .'-]+$/u.test(cleaned) ? cleaned : null;
}

export function normalizeAdminLabel(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length > 0 && cleaned.length <= maxLength && /^[\p{L}\p{M}\d .,'’()_+\/-]+$/u.test(cleaned) ? cleaned : null;
}

export function normalizeAdminPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{6,14}$/.test(cleaned) ? cleaned : null;
}

export function normalizeAdminEmail(value: unknown): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
}

export function normalizeAdminNotes(value: unknown, maxLength = 2000): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const notes = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return notes.length <= maxLength ? notes || null : undefined;
}
