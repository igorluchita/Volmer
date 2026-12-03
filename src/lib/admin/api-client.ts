export class AdminApiError extends Error {
  constructor(readonly code: string, readonly status: number) {
    super(code);
    this.name = "AdminApiError";
  }
}

export async function requestAdminApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!path.startsWith("/api/") || path.startsWith("//") || path.includes("\\")) {
    throw new AdminApiError("invalid_api_path", 0);
  }
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(path, {
    ...init,
    headers,
    cache: "no-store",
    credentials: "same-origin",
    redirect: "error",
  });
  let payload: unknown = null;
  if (response.status !== 204) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.toLowerCase().includes("application/json")) {
      try { payload = await response.json(); } catch { payload = null; }
    }
  }
  if (!response.ok) {
    const errorCode = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
      ? payload.error
      : response.status === 503 ? "service_unavailable" : "request_failed";
    throw new AdminApiError(errorCode, response.status);
  }
  return payload as T;
}
