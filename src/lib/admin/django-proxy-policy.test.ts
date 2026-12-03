import { describe, expect, it } from "vitest";
import { buildAllowedDjangoQuery, isAllowedDjangoProxyOperation, isValidDjangoIdempotencyKey, requiresDjangoIdempotencyKey } from "@/lib/admin/django-proxy-policy";

describe("Django proxy allowlist", () => {
  it("allows only contract routes and methods", () => {
    expect(isAllowedDjangoProxyOperation(["clients", "12", "anamneses"], "POST")).toBe(true);
    expect(isAllowedDjangoProxyOperation(["trials", "12", "convert-to-purchase"], "POST")).toBe(true);
    expect(isAllowedDjangoProxyOperation(["integrations", "bookings"], "POST")).toBe(false);
    expect(isAllowedDjangoProxyOperation(["clients", "12", "../vouchers"], "GET")).toBe(false);
    expect(isAllowedDjangoProxyOperation(["clients", "12"], "DELETE")).toBe(false);
  });

  it("forwards only validated, contract-approved query parameters", () => {
    const allowed = buildAllowedDjangoQuery(["clients"], new URLSearchParams("q=Mara&category=consulted&page=1&pageSize=25"));
    expect(allowed?.toString()).toBe("q=Mara&category=consulted&page=1&pageSize=25");
    expect(buildAllowedDjangoQuery(["clients"], new URLSearchParams("email=a%40example.com"))).toBeNull();
    expect(buildAllowedDjangoQuery(["clients"], new URLSearchParams("q=x&category=admin"))).toBeNull();
    expect(buildAllowedDjangoQuery(["clients"], new URLSearchParams("q=x&q=y"))).toBeNull();
  });

  it("requires an idempotency key for contract writes that must not duplicate", () => {
    expect(requiresDjangoIdempotencyKey(["trials", "12", "convert-to-purchase"], "POST")).toBe(true);
    expect(requiresDjangoIdempotencyKey(["clients", "12"], "PATCH")).toBe(false);
    expect(isValidDjangoIdempotencyKey("web-550e8400-e29b-41d4-a716")).toBe(true);
    expect(isValidDjangoIdempotencyKey("short")).toBe(false);
    expect(isValidDjangoIdempotencyKey("invalid key with spaces")).toBe(false);
  });
});
