import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminApiError, requestAdminApi } from "@/lib/admin/api-client";

describe("same-origin admin API client", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uses no-store, same-origin cookies, and never sends a CSRF token from JavaScript", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ ready: true }), { status: 200, headers: { "Content-Type": "application/json" } }));
    await requestAdminApi<{ ready: true }>("/api/v1/auth/csrf/");
    const init = fetchSpy.mock.calls[0]?.[1];
    const headers = new Headers(init?.headers);

    expect(init?.credentials).toBe("same-origin");
    expect(init?.cache).toBe("no-store");
    expect(headers.has("X-CSRFToken")).toBe(false);
    expect(headers.has("Authorization")).toBe(false);
  });

  it("rejects API paths outside the same-origin route namespace", async () => {
    await expect(requestAdminApi("https://example.invalid/api/v1/clients/")).rejects.toMatchObject({ code: "invalid_api_path" });
    await expect(requestAdminApi("//example.invalid/api/v1/clients/")).rejects.toMatchObject({ code: "invalid_api_path" });
  });

  it("exposes only a safe error code rather than an upstream response body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ error: "permission_denied", message: "Private clinical detail" }), { status: 403, headers: { "Content-Type": "application/json" } }));
    try {
      await requestAdminApi("/api/v1/clients/");
      throw new Error("Expected request to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(AdminApiError);
      expect((error as Error).message).toBe("permission_denied");
      expect((error as Error).message).not.toContain("Private clinical detail");
    }
  });
});
