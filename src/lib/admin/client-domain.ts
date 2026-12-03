import type { components } from "@/lib/admin/generated/openapi";

export type ClientCategory = components["schemas"]["ClientCategory"];

export function classifyClient(input: { completedConsultations: number; purchaseCount: number }): ClientCategory {
  if (input.purchaseCount > 0) return "fitted";
  if (input.completedConsultations > 0) return "consulted";
  return "unconsulted";
}

export function isTrialDueSoon(trialEndDate: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trialEndDate) || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return false;
  const end = Date.parse(`${trialEndDate}T00:00:00Z`);
  const start = Date.parse(`${today}T00:00:00Z`);
  const dayDifference = Math.round((end - start) / 86_400_000);
  return Number.isFinite(dayDifference) && dayDifference >= 0 && dayDifference <= 6;
}

export type TimelineEvent = components["schemas"]["TimelineEvent"];

export function sortTimelineNewestFirst(events: readonly TimelineEvent[]): TimelineEvent[] {
  return [...events].sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt));
}

export type DemoTrial = components["schemas"]["Trial"];
export type HearingAidPurchase = components["schemas"]["HearingAid"];

export type TrialConversion =
  | { ok: true; trials: DemoTrial[]; hearingAids: HearingAidPurchase[] }
  | { ok: false; reason: "trial_not_found" | "trial_not_active" | "already_converted" };

export function convertTrialToPurchase(
  trialId: number,
  purchase: HearingAidPurchase,
  trials: readonly DemoTrial[],
  hearingAids: readonly HearingAidPurchase[],
): TrialConversion {
  if (hearingAids.some((item) => item.sourceTrialId === trialId)) return { ok: false, reason: "already_converted" };
  const target = trials.find((item) => item.id === trialId);
  if (!target) return { ok: false, reason: "trial_not_found" };
  if (target.status !== "active") return { ok: false, reason: "trial_not_active" };
  const convertedPurchase = { ...purchase, sourceTrialId: trialId };
  return {
    ok: true,
    trials: trials.map((item) => item.id === trialId ? { ...item, status: "purchased" } : item),
    hearingAids: [...hearingAids, convertedPurchase],
  };
}
