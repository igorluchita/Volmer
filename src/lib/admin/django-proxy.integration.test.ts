import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/v1/[...path]/route";

const origin = "http://localhost:3000";

function routeContext(...path: string[]) {
  return { params: Promise.resolve({ path }) };
}

describe("Django BFF route integration", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("sets HttpOnly CSRF cookie and returns only a ready flag", async () => {
    vi.stubEnv("VOLMER_DJANGO_API_URL", "http://127.0.0.1:8000/api/v1");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ csrfToken: "backend-secret-value" }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Set-Cookie": "csrftoken=csrf-secret-1234567890; Path=/; SameSite=Lax" },
    }));

    const request = new NextRequest(`${origin}/api/v1/auth/csrf/`);
    const response = await GET(request, routeContext("auth", "csrf"));
    const body = await response.json() as Record<string, unknown>;
    const cookie = response.headers.get("set-cookie") ?? "";

    expect(body).toEqual({ ready: true });
    expect(JSON.stringify(body)).not.toContain("backend-secret-value");
    expect(cookie).toContain("volmer_django_csrf=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).not.toContain("backend-secret-value");
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("injects the HttpOnly CSRF secret upstream after same-origin validation", async () => {
    vi.stubEnv("VOLMER_DJANGO_API_URL", "http://127.0.0.1:8000/api/v1");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ authenticated: true, username: "demo", role: "admin", permissions: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Set-Cookie": "sessionid=session-demo-1234567890; Path=/; HttpOnly; SameSite=Lax" },
    }));

    const request = new NextRequest(`${origin}/api/v1/auth/login/`, {
      method: "POST",
      headers: { Origin: origin, Cookie: "volmer_django_csrf=csrf-secret-1234567890", "Content-Type": "application/json" },
      body: JSON.stringify({ username: "demo", password: "fictional-password" }),
    });
    const response = await POST(request, routeContext("auth", "login"));
    const upstreamOptions = fetchSpy.mock.calls[0]?.[1];
    const upstreamHeaders = new Headers(upstreamOptions?.headers);
    const body = await response.json() as Record<string, unknown>;

    expect(upstreamHeaders.get("X-CSRFToken")).toBe("csrf-secret-1234567890");
    expect(upstreamHeaders.get("Cookie")).toContain("csrftoken=csrf-secret-1234567890");
    expect(upstreamHeaders.has("Authorization")).toBe(false);
    expect(body).not.toHaveProperty("csrfToken");
    expect(response.headers.get("set-cookie")).toContain("volmer_django_session=");
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  });

  it("rejects cross-origin writes before contacting Django", async () => {
    vi.stubEnv("VOLMER_DJANGO_API_URL", "http://127.0.0.1:8000/api/v1");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = new NextRequest(`${origin}/api/v1/auth/login/`, {
      method: "POST",
      headers: { Origin: "https://attacker.invalid", "Content-Type": "application/json" },
      body: JSON.stringify({ username: "demo", password: "fictional-password" }),
    });

    const response = await POST(request, routeContext("auth", "login"));
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
