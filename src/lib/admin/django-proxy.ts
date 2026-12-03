import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { buildAllowedDjangoQuery, isAllowedDjangoProxyOperation, isValidDjangoIdempotencyKey, requiresDjangoIdempotencyKey, type DjangoProxyMethod } from "@/lib/admin/django-proxy-policy";

const SESSION_COOKIE = "volmer_django_session";
const CSRF_COOKIE = "volmer_django_csrf";
const MAX_REQUEST_BYTES = 64 * 1024;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const UPSTREAM_TIMEOUT_MS = 8_000;

const noStoreHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

export async function proxyDjangoApi(request: NextRequest, segments: readonly string[], method: DjangoProxyMethod): Promise<NextResponse> {
  if (!isAllowedDjangoProxyOperation(segments, method)) return jsonError(404, "not_found");
  const query = buildAllowedDjangoQuery(segments, request.nextUrl.searchParams);
  if (!query) return jsonError(400, "invalid_query");
  if (method !== "GET" && !sameOriginRequest(request)) return jsonError(403, "invalid_origin");
  const idempotencyKey = request.headers.get("idempotency-key");
  if ((requiresDjangoIdempotencyKey(segments, method) && (!idempotencyKey || !isValidDjangoIdempotencyKey(idempotencyKey))) || (idempotencyKey && !isValidDjangoIdempotencyKey(idempotencyKey))) return jsonError(400, "invalid_idempotency_key");

  const isLogin = segments.join("/") === "auth/login";
  const isCsrfBootstrap = segments.join("/") === "auth/csrf";
  const sessionId = request.cookies.get(SESSION_COOKIE)?.value;
  if (!isLogin && !isCsrfBootstrap && segments.join("/") !== "auth/session" && !sessionId) return jsonError(401, "unauthenticated");

  const csrfToken = request.cookies.get(CSRF_COOKIE)?.value;
  if (method !== "GET" && !csrfToken) return jsonError(403, "csrf_failed");

  let requestBody: string | undefined;
  if (method !== "GET") {
    const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.startsWith("application/json")) return jsonError(415, "unsupported_media_type");
    requestBody = await request.text();
    if (new TextEncoder().encode(requestBody).byteLength > MAX_REQUEST_BYTES) return jsonError(413, "request_too_large");
    try {
      const parsed: unknown = JSON.parse(requestBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return jsonError(400, "invalid_json");
    } catch {
      return jsonError(400, "invalid_json");
    }
  }

  const upstreamBase = getDjangoBaseUrl();
  if (!upstreamBase) return jsonError(503, "backend_unavailable");

  const encodedPath = segments.map((segment) => encodeURIComponent(segment)).join("/");
  const upstreamUrl = new URL(`${encodedPath}/${query.size ? `?${query.toString()}` : ""}`, ensureTrailingSlash(upstreamBase));
  const headers = new Headers({ Accept: "application/json" });
  if (requestBody !== undefined) headers.set("Content-Type", "application/json");
  const cookiePairs = [sessionId ? `sessionid=${sessionId}` : "", csrfToken ? `csrftoken=${csrfToken}` : ""].filter(Boolean);
  if (cookiePairs.length) headers.set("Cookie", cookiePairs.join("; "));
  // The HttpOnly cookie never reaches browser JavaScript. The BFF supplies Django's
  // CSRF header from that cookie only after validating the browser Origin above.
  if (method !== "GET" && csrfToken) headers.set("X-CSRFToken", csrfToken);
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);
  if (method !== "GET") headers.set("Origin", request.nextUrl.origin);

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      method,
      headers,
      body: requestBody,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return jsonError(503, "backend_unavailable");
  }

  if (upstream.status >= 300 && upstream.status < 400) return jsonError(502, "backend_invalid_response");
  const responseCookies = parseDjangoCookies(upstream.headers.getSetCookie?.() ?? []);
  const isLogout = segments.join("/") === "auth/logout";
  if (upstream.status !== 204) {
    const contentType = upstream.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("application/json")) return jsonError(502, "backend_invalid_response");
  }
  let bytes = new Uint8Array();
  if (upstream.status !== 204) {
    const body = new Uint8Array(await upstream.arrayBuffer());
    if (body.byteLength > MAX_RESPONSE_BYTES) return jsonError(502, "backend_response_too_large");
    bytes = body;
  }

  if (!upstream.ok) {
    const code = safeErrorCode(bytes, upstream.status);
    const response = jsonError(upstream.status, code);
    applyDjangoCookies(response, responseCookies, request);
    if (upstream.status === 401 || (isLogout && upstream.status === 403)) clearDjangoCookies(response, request);
    return response;
  }

  const isCsrfBootstrapResponse = isCsrfBootstrap && upstream.ok;
  const response = new NextResponse(isCsrfBootstrapResponse ? JSON.stringify({ ready: true }) : upstream.status === 204 ? null : bytes, {
    status: upstream.status,
    headers: { ...noStoreHeaders, ...(upstream.status === 204 ? {} : { "Content-Type": "application/json; charset=utf-8" }) },
  });
  applyDjangoCookies(response, responseCookies, request);
  if (isLogout) clearDjangoCookies(response, request);
  return response;
}

function getDjangoBaseUrl(): URL | null {
  const raw = process.env.VOLMER_DJANGO_API_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const local = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
    if ((!local && url.protocol !== "https:") || (local && !["https:", "http:"].includes(url.protocol))) return null;
    if (url.username || url.password || url.search || url.hash || !url.pathname.replace(/\/$/, "").endsWith("/api/v1")) return null;
    return url;
  } catch {
    return null;
  }
}

function ensureTrailingSlash(url: URL): URL {
  const copy = new URL(url);
  if (!copy.pathname.endsWith("/")) copy.pathname += "/";
  return copy;
}

function sameOriginRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === request.nextUrl.origin; }
  catch { return false; }
}

type DjangoCookies = { sessionId?: string | null; csrfToken?: string | null };

function parseDjangoCookies(setCookies: string[]): DjangoCookies {
  const result: DjangoCookies = {};
  for (const cookie of setCookies) {
    const pair = cookie.split(";", 1)[0];
    const separator = pair.indexOf("=");
    if (separator < 1) continue;
    const name = pair.slice(0, separator);
    const value = pair.slice(separator + 1);
    if (value && !/^[A-Za-z0-9._~-]+$/.test(value)) continue;
    if (name === "sessionid") result.sessionId = value || null;
    if (name === "csrftoken") result.csrfToken = value || null;
  }
  return result;
}

function applyDjangoCookies(response: NextResponse, cookies: DjangoCookies, request: NextRequest): void {
  const secure = request.nextUrl.protocol === "https:";
  if (cookies.sessionId === null) response.cookies.delete({ name: SESSION_COOKIE, path: "/api/v1" });
  else if (cookies.sessionId) response.cookies.set(SESSION_COOKIE, cookies.sessionId, { httpOnly: true, secure, sameSite: "strict", path: "/api/v1", maxAge: 8 * 60 * 60 });
  if (cookies.csrfToken === null) response.cookies.set(CSRF_COOKIE, "", { httpOnly: true, secure, sameSite: "strict", path: "/api/v1", maxAge: 0 });
  else if (cookies.csrfToken) response.cookies.set(CSRF_COOKIE, cookies.csrfToken, { httpOnly: true, secure, sameSite: "strict", path: "/api/v1", maxAge: 8 * 60 * 60 });
}

function clearDjangoCookies(response: NextResponse, request: NextRequest): void {
  const secure = request.nextUrl.protocol === "https:";
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, secure, sameSite: "strict", path: "/api/v1", maxAge: 0 });
  response.cookies.set(CSRF_COOKIE, "", { httpOnly: true, secure, sameSite: "strict", path: "/api/v1", maxAge: 0 });
}

function safeErrorCode(bytes: Uint8Array, status: number): string {
  try {
    const body: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (body && typeof body === "object" && "error" in body && typeof body.error === "string" && /^[a-z0-9_]{1,80}$/.test(body.error)) return body.error;
  } catch { /* Return only a non-sensitive status code to the browser. */ }
  if (status === 401) return "unauthenticated";
  if (status === 403) return "permission_denied";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 429) return "rate_limited";
  if (status === 422 || status === 400) return "validation_error";
  return "request_failed";
}

function jsonError(status: number, code: string): NextResponse {
  const messages: Record<string, string> = {
    unauthenticated: "Autentificare necesară.",
    permission_denied: "Operația nu este permisă.",
    invalid_origin: "Cerere respinsă.",
    invalid_query: "Parametri de căutare invalizi.",
    csrf_failed: "Cererea nu a putut fi verificată.",
    unsupported_media_type: "Format de cerere nesuportat.",
    request_too_large: "Cererea depășește dimensiunea permisă.",
    invalid_json: "Corpul cererii nu este valid.",
    invalid_idempotency_key: "Cererea nu are un identificator valid.",
    backend_unavailable: "Serviciul administrativ nu este disponibil.",
    backend_invalid_response: "Serviciul administrativ a răspuns într-un format neașteptat.",
    backend_response_too_large: "Răspunsul serviciului este prea mare.",
    not_found: "Înregistrarea nu a fost găsită.",
    conflict: "Înregistrarea a fost deja procesată.",
    rate_limited: "Încearcă din nou mai târziu.",
    validation_error: "Verifică datele introduse.",
    request_failed: "Cererea nu a putut fi procesată.",
  };
  return NextResponse.json({ error: code, message: messages[code] ?? "Cererea nu a putut fi procesată." }, { status, headers: noStoreHeaders });
}
