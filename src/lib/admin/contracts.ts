import type { ClientCategory } from "@/lib/admin/client-domain";
import type { StaffRole } from "@/lib/admin/permissions";

export type AdminClient = {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  preferredLocale: "ro" | "ru";
  notes: string | null;
  source: "website" | "manual";
  createdAt: string;
  updatedAt: string;
  category: ClientCategory;
  consultationCount: number;
  purchaseCount: number;
};

export type AdminAppointment = {
  id: number;
  clientId: number | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  appointmentDate: string;
  appointmentTime: string;
  appointmentFor: "self" | "parent";
  status: "scheduled" | "completed" | "cancelled" | "no_show";
  source: "website" | "manual";
  internalNote: string | null;
};

export type AdminTrial = {
  id: number;
  clientId: number | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  deviceBrand: string;
  deviceModel: string;
  serialNumber: string | null;
  trialStartDate: string;
  trialEndDate: string;
  status: "active" | "returned" | "purchased" | "cancelled";
  notes: string | null;
  createdBy: string;
};

export type AdminDashboard = {
  periodStart: string;
  today: string;
  appointments30d: number;
  upcomingAppointments7d: number;
  clientsTotal: number;
  clientsNew30d: number;
  vouchersTotal: number;
  vouchersValid: number;
  trialsActive: number;
  trialsDueSoon: number;
  upcomingAppointments: AdminAppointment[];
  trialAlerts: AdminTrial[];
};

export type AdminClientCategoryCounts = Record<ClientCategory, number>;

export type AdminSystemHealth = {
  checkedAt: string;
  database: { status: "connected" | "unavailable"; version: string | null };
  tables: Array<{ key: "vouchers" | "clients" | "appointments" | "trials"; label: string; status: "ready" | "missing" | "unknown" }>;
};

export type AdminClientListResponse = { clients: AdminClient[]; counts: AdminClientCategoryCounts };
export type AdminClientDetailsResponse = { client: AdminClient; appointments: AdminAppointment[]; trials: AdminTrial[] };
export type StaffLoginResponse = { ok: true; username: string; role: StaffRole };
