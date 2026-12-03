import { requestAdminApi } from "@/lib/admin/api-client";
import type {
  AdminAppointment,
  AdminClient,
  AdminClientDetailsResponse,
  AdminClientListResponse,
  AdminDashboard,
  AdminSystemHealth,
  AdminTrial,
  StaffLoginResponse,
} from "@/lib/admin/contracts";
import type { ClientCategory } from "@/lib/admin/client-domain";

export const adminServices = {
  auth: {
    login: (credentials: { username: string; password: string }) => requestAdminApi<StaffLoginResponse>("/api/vouchers/staff/login/", { method: "POST", body: JSON.stringify(credentials) }),
    logout: () => requestAdminApi<{ ok: true }>("/api/vouchers/staff/logout/", { method: "POST" }),
  },
  dashboard: {
    get: () => requestAdminApi<AdminDashboard>("/api/admin/dashboard/"),
  },
  appointments: {
    list: () => requestAdminApi<{ appointments: AdminAppointment[] }>("/api/admin/appointments/"),
    updateStatus: (id: number, status: "completed" | "no_show") => requestAdminApi<{ ok: true }>("/api/admin/appointments/", { method: "PATCH", body: JSON.stringify({ id, status }) }),
  },
  clients: {
    list: (query = "", category: ClientCategory | "all" = "all") => requestAdminApi<AdminClientListResponse>(`/api/admin/clients/?q=${encodeURIComponent(query)}&category=${category}`),
    get: (id: number) => requestAdminApi<AdminClientDetailsResponse>(`/api/admin/clients/${id}/`),
    create: (input: Pick<AdminClient, "firstName" | "lastName" | "phone" | "email" | "preferredLocale" | "notes">) => requestAdminApi<{ ok: true; id: number }>("/api/admin/clients/", { method: "POST", body: JSON.stringify(input) }),
    update: (id: number, input: Pick<AdminClient, "firstName" | "lastName" | "phone" | "email" | "preferredLocale" | "notes">) => requestAdminApi<{ ok: true }>(`/api/admin/clients/${id}/`, { method: "PATCH", body: JSON.stringify(input) }),
  },
  trials: {
    list: (status: "all" | AdminTrial["status"] = "all") => requestAdminApi<{ trials: AdminTrial[] }>(`/api/admin/trials/?status=${status}`),
    create: (input: Record<string, unknown>) => requestAdminApi<{ ok: true; id: number }>("/api/admin/trials/", { method: "POST", body: JSON.stringify(input) }),
    update: (id: number, input: { status: AdminTrial["status"]; notes?: string | null }) => requestAdminApi<{ ok: true }>(`/api/admin/trials/${id}/`, { method: "PATCH", body: JSON.stringify(input) }),
  },
  system: {
    health: () => requestAdminApi<AdminSystemHealth>("/api/admin/system/health/"),
  },
  vouchers: {
    lookup: (code: string) => requestAdminApi<{ voucher: unknown }>("/api/vouchers/staff/lookup/", { method: "POST", body: JSON.stringify({ code }) }),
    redeem: (code: string) => requestAdminApi<{ voucher: unknown }>("/api/vouchers/staff/redeem/", { method: "POST", body: JSON.stringify({ code }) }),
  },
} satisfies {
  auth: { login: (credentials: { username: string; password: string }) => Promise<StaffLoginResponse>; logout: () => Promise<{ ok: true }> };
  dashboard: { get: () => Promise<AdminDashboard> };
  appointments: { list: () => Promise<{ appointments: AdminAppointment[] }>; updateStatus: (id: number, status: "completed" | "no_show") => Promise<{ ok: true }> };
  clients: {
    list: (query?: string, category?: ClientCategory | "all") => Promise<AdminClientListResponse>;
    get: (id: number) => Promise<AdminClientDetailsResponse>;
    create: (input: Pick<AdminClient, "firstName" | "lastName" | "phone" | "email" | "preferredLocale" | "notes">) => Promise<{ ok: true; id: number }>;
    update: (id: number, input: Pick<AdminClient, "firstName" | "lastName" | "phone" | "email" | "preferredLocale" | "notes">) => Promise<{ ok: true }>;
  };
  trials: {
    list: (status?: "all" | AdminTrial["status"]) => Promise<{ trials: AdminTrial[] }>;
    create: (input: Record<string, unknown>) => Promise<{ ok: true; id: number }>;
    update: (id: number, input: { status: AdminTrial["status"]; notes?: string | null }) => Promise<{ ok: true }>;
  };
  system: { health: () => Promise<AdminSystemHealth> };
  vouchers: { lookup: (code: string) => Promise<{ voucher: unknown }>; redeem: (code: string) => Promise<{ voucher: unknown }> };
};
