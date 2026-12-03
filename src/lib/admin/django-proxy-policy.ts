export type DjangoProxyMethod = "GET" | "POST" | "PATCH";

const recordId = /^[1-9]\d{0,18}$/;
const safeDate = /^\d{4}-\d{2}-\d{2}$/;
const idempotencyKey = /^[A-Za-z0-9._:-]{16,128}$/;
const queryKeysByResource: Record<string, readonly string[]> = {
  clients: ["q", "category", "page", "pageSize"],
  appointments: ["clientId", "status", "from", "to", "page", "pageSize"],
  trials: ["clientId", "status", "page", "pageSize"],
  vouchers: ["clientId", "status", "code", "page", "pageSize"],
};

export function isAllowedDjangoProxyOperation(segments: readonly string[], method: string): method is DjangoProxyMethod {
  const normalized = method.toUpperCase();
  if (!(["GET", "POST", "PATCH"] as const).includes(normalized as DjangoProxyMethod)) return false;
  const path = segments.join("/");
  if (path === "auth/csrf" || path === "auth/session" || path === "dashboard") return normalized === "GET";
  if (path === "auth/login" || path === "auth/logout") return normalized === "POST";
  if (path === "clients" || path === "appointments" || path === "trials") return normalized === "GET" || normalized === "POST";
  if (path === "vouchers") return normalized === "GET";
  if (/^clients\/[1-9]\d{0,18}$/.test(path)) return normalized === "GET" || normalized === "PATCH";
  if (/^clients\/[1-9]\d{0,18}\/(anamneses|hearing-aids)$/.test(path)) return normalized === "GET" || normalized === "POST";
  if (/^clients\/[1-9]\d{0,18}\/timeline$/.test(path)) return normalized === "GET";
  if (/^appointments\/[1-9]\d{0,18}$/.test(path) || /^trials\/[1-9]\d{0,18}$/.test(path)) return normalized === "PATCH";
  if (/^trials\/[1-9]\d{0,18}\/convert-to-purchase$/.test(path)) return normalized === "POST";
  if (/^vouchers\/[1-9]\d{0,18}\/redeem$/.test(path)) return normalized === "POST";
  return false;
}

export function buildAllowedDjangoQuery(pathSegments: readonly string[], source: URLSearchParams): URLSearchParams | null {
  const resource = pathSegments[0];
  const allowedKeys = resource ? queryKeysByResource[resource] ?? [] : [];
  const result = new URLSearchParams();
  for (const key of new Set(source.keys())) {
    if (!allowedKeys.includes(key) || source.getAll(key).length !== 1) return null;
    const value = source.get(key) ?? "";
    if (!isValidQueryValue(key, value)) return null;
    result.set(key, value);
  }
  return result;
}

export function requiresDjangoIdempotencyKey(segments: readonly string[], method: DjangoProxyMethod): boolean {
  if (method !== "POST") return false;
  const path = segments.join("/");
  return path === "clients"
    || path === "appointments"
    || path === "trials"
    || /^clients\/[1-9]\d{0,18}\/(anamneses|hearing-aids)$/.test(path)
    || /^trials\/[1-9]\d{0,18}\/convert-to-purchase$/.test(path)
    || /^vouchers\/[1-9]\d{0,18}\/redeem$/.test(path);
}

export function isValidDjangoIdempotencyKey(value: string): boolean {
  return idempotencyKey.test(value);
}

function isValidQueryValue(key: string, value: string): boolean {
  if (key === "q") return value.length <= 100 && !/[\u0000-\u001f\u007f]/.test(value);
  if (key === "category") return ["all", "consulted", "fitted", "unconsulted"].includes(value);
  if (key === "status") return ["all", "scheduled", "completed", "cancelled", "no_show", "active", "returned", "purchased", "pending", "valid", "redeemed", "expired"].includes(value);
  if (key === "from" || key === "to") return safeDate.test(value);
  if (key === "page") return /^\d{1,6}$/.test(value) && Number(value) >= 1;
  if (key === "pageSize") return /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100;
  if (key === "clientId") return recordId.test(value);
  if (key === "code") return value.length >= 1 && value.length <= 40 && /^[A-Za-z0-9-]+$/.test(value);
  return false;
}
