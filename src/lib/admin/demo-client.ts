import type { components } from "@/lib/admin/generated/openapi";
import { sortTimelineNewestFirst, type DemoTrial, type HearingAidPurchase, type TimelineEvent } from "@/lib/admin/client-domain";

export type DemoAnamnesis = components["schemas"]["Anamnesis"];
export type DemoAppointment = components["schemas"]["Appointment"];
export type DemoVoucher = components["schemas"]["Voucher"];
export type DemoClient = components["schemas"]["Client"];

export type DemoClientProfile = {
  client: DemoClient;
  administrativeNotes: string;
  anamneses: DemoAnamnesis[];
  appointments: DemoAppointment[];
  trials: DemoTrial[];
  hearingAids: HearingAidPurchase[];
  vouchers: DemoVoucher[];
  timeline: TimelineEvent[];
};

const demoProfile: DemoClientProfile = {
  client: {
    id: 9001,
    firstName: "Mara",
    lastName: "Exemplu · DEMO",
    birthDate: "1981-06-17",
    phone: "+373000000000",
    email: "mara.demo@example.invalid",
    preferredLocale: "ro",
    category: "consulted",
    consultationCount: 2,
    purchaseCount: 0,
    notes: "Profil și date fictive pentru previzualizarea interfeței.",
    source: "manual",
    createdAt: "2026-09-18T07:15:00Z",
    updatedAt: "2026-11-21T09:30:00Z",
  },
  administrativeNotes: "Profil și date fictive pentru previzualizarea interfeței.",
  anamneses: [{
    id: 9001,
    clientId: 9001,
    createdAt: "2026-11-21T09:30:00Z",
    createdBy: "Demo Acustic",
    reason: "Exemplu fictiv: dificultate de înțelegere a conversațiilor în încăperi aglomerate.",
    onsetAndCourse: "Exemplu fictiv: observată treptat în ultimii doi ani.",
    affectedEar: "both",
    tinnitus: "Exemplu fictiv: nu este raportat.",
    vertigo: "Exemplu fictiv: nu este raportat.",
    otalgia: "Exemplu fictiv: nu este raportată.",
    entHistory: "Exemplu fictiv: fără antecedente relevante în acest demo.",
    surgeries: "Exemplu fictiv: niciuna menționată.",
    noiseExposure: "Exemplu fictiv: expunere redusă la zgomot.",
    associatedConditionsAndMedication: "Exemplu fictiv: informație demonstrativă, fără valoare clinică.",
    priorHearingAidExperience: "Exemplu fictiv: nu a folosit aparate auditive.",
    communicationDifficulties: "Exemplu fictiv: conversații de grup și vorbire la distanță.",
    patientExpectations: "Exemplu fictiv: înțelegerea mai ușoară a conversațiilor.",
    audiologistObservations: "Înregistrare demonstrativă. Nu reprezintă o evaluare clinică.",
  }],
  appointments: [
    { id: 9002, clientId: 9001, date: "2026-11-21", time: "11:00", appointmentFor: "self", status: "completed", source: "manual", internalNote: null, createdAt: "2026-11-21T07:00:00Z", updatedAt: "2026-11-21T09:30:00Z" },
    { id: 9001, clientId: 9001, date: "2026-10-02", time: "09:30", appointmentFor: "self", status: "completed", source: "manual", internalNote: null, createdAt: "2026-09-25T07:00:00Z", updatedAt: "2026-10-02T06:30:00Z" },
  ],
  trials: [
    { id: 9002, clientId: 9001, brand: "Brand demo", model: "Model A", serialNumber: "SER-DEMO-001", ear: "left", startDate: "2026-11-28", endDate: "2026-12-05", notes: null, status: "active", createdAt: "2026-11-28T08:00:00Z", createdBy: "Demo Acustic", convertedHearingAidId: null },
    { id: 9001, clientId: 9001, brand: "Brand demo", model: "Model B", serialNumber: null, ear: "right", startDate: "2026-10-02", endDate: "2026-10-16", notes: null, status: "returned", createdAt: "2026-10-02T07:20:00Z", createdBy: "Demo Acustic", convertedHearingAidId: null },
  ],
  hearingAids: [],
  vouchers: [{ id: 9001, clientId: 9001, code: "VOL-DEMO-0001", amount: { amount: 1000, currency: "MDL" }, state: "redeemed", expiresOn: "2027-01-30", createdAt: "2026-11-21T09:31:00Z", redeemedAt: "2026-11-21T10:05:00Z", redeemedBy: "Demo Reception" }],
  timeline: sortTimelineNewestFirst([
    { id: 9001, occurredAt: "2026-09-18T07:15:00Z", category: "client", description: "Fișa demo a fost creată", actor: "Demo Reception", relatedId: 9001 },
    { id: 9002, occurredAt: "2026-10-02T06:30:00Z", category: "consultation", description: "Consultație demonstrativă finalizată", actor: "Demo Acustic", relatedId: 9001 },
    { id: 9003, occurredAt: "2026-10-02T07:20:00Z", category: "trial", description: "A început proba pentru Brand demo · Model B", actor: "Demo Acustic", relatedId: 9001 },
    { id: 9004, occurredAt: "2026-10-16T12:00:00Z", category: "trial", description: "Aparatul demo a fost returnat; istoricul probei rămâne în fișă", actor: "Demo Acustic", relatedId: 9001 },
    { id: 9005, occurredAt: "2026-11-05T11:10:00Z", category: "administrative", description: "Notița administrativă demo a fost actualizată", actor: "Demo Admin", relatedId: 9001 },
    { id: 9006, occurredAt: "2026-11-21T09:30:00Z", category: "anamnesis", description: "A fost adăugată o anamneză demonstrativă", actor: "Demo Acustic", relatedId: 9001 },
    { id: 9007, occurredAt: "2026-11-21T09:00:00Z", category: "consultation", description: "Consultație demonstrativă finalizată", actor: "Demo Acustic", relatedId: 9002 },
    { id: 9008, occurredAt: "2026-11-21T10:05:00Z", category: "voucher", description: "Voucherul fictiv VOL-DEMO-0001 a fost marcat utilizat", actor: "Demo Reception", relatedId: 9001 },
    { id: 9009, occurredAt: "2026-11-28T08:00:00Z", category: "trial", description: "A început proba pentru Brand demo · Model A", actor: "Demo Acustic", relatedId: 9002 },
  ]),
};

export function createDemoClientProfile(): DemoClientProfile {
  return structuredClone(demoProfile);
}
