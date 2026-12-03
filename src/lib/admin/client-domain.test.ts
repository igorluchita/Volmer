import { describe, expect, it } from "vitest";
import { classifyClient, convertTrialToPurchase, isTrialDueSoon, sortTimelineNewestFirst, type DemoTrial, type HearingAidPurchase, type TimelineEvent } from "@/lib/admin/client-domain";

describe("client classification", () => {
  it("classifies from a completed consultation unless a purchase exists", () => {
    expect(classifyClient({ completedConsultations: 1, purchaseCount: 0 })).toBe("consulted");
    expect(classifyClient({ completedConsultations: 0, purchaseCount: 1 })).toBe("fitted");
    expect(classifyClient({ completedConsultations: 4, purchaseCount: 2 })).toBe("fitted");
    expect(classifyClient({ completedConsultations: 0, purchaseCount: 0 })).toBe("unconsulted");
  });
});

describe("trial deadline and conversion", () => {
  it("includes today and the next six days, but excludes expired and day seven", () => {
    expect(isTrialDueSoon("2026-12-01", "2026-12-01")).toBe(true);
    expect(isTrialDueSoon("2026-12-07", "2026-12-01")).toBe(true);
    expect(isTrialDueSoon("2026-11-30", "2026-12-01")).toBe(false);
    expect(isTrialDueSoon("2026-12-08", "2026-12-01")).toBe(false);
    expect(isTrialDueSoon("invalid", "2026-12-01")).toBe(false);
  });

  it("keeps the trial record and prevents converting the same trial twice", () => {
    const trials: DemoTrial[] = [{ id: 1, clientId: 7, brand: "Demo", model: "A1", serialNumber: "SER-DEMO", ear: "left", startDate: "2026-11-20", endDate: "2026-12-10", notes: null, status: "active", createdAt: "2026-11-20T08:00:00Z", createdBy: "Demo Acustic", convertedHearingAidId: null }];
    const purchase: HearingAidPurchase = { id: 2, clientId: 7, sourceTrialId: null, brand: "Demo", model: "A1", serialNumber: "SER-DEMO", ear: "left", purchaseDate: "2026-12-01", price: { amount: 1000, currency: "MDL" }, warrantyUntil: "2028-12-01", status: "active", notes: null, createdAt: "2026-12-01T08:00:00Z", createdBy: "Demo Acustic" };
    const first = convertTrialToPurchase(1, purchase, trials, []);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.trials).toHaveLength(1);
    expect(first.trials[0].status).toBe("purchased");
    expect(first.trials[0].id).toBe(1);
    expect(first.hearingAids[0].sourceTrialId).toBe(1);
    expect(convertTrialToPurchase(1, { ...purchase, id: 3 }, first.trials, first.hearingAids)).toEqual({ ok: false, reason: "already_converted" });
  });
});

describe("client timeline", () => {
  it("sorts newest first without mutating the source", () => {
    const events: TimelineEvent[] = [
      { id: 1, occurredAt: "2026-10-01T09:00:00Z", category: "client", description: "created", actor: "Demo", relatedId: null },
      { id: 2, occurredAt: "2026-12-01T09:00:00Z", category: "anamnesis", description: "added", actor: "Demo", relatedId: null },
    ];
    expect(sortTimelineNewestFirst(events).map((item) => item.id)).toEqual([2, 1]);
    expect(events[0].id).toBe(1);
  });
});
