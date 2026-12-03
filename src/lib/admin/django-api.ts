import { requestAdminApi } from "@/lib/admin/api-client";
import type { components, paths } from "@/lib/admin/generated/openapi";

export type ApiClient = components["schemas"]["Client"];
export type ApiClientPage = components["schemas"]["ClientPage"];
export type ApiAnamnesis = components["schemas"]["Anamnesis"];
export type ApiAnamnesisWrite = components["schemas"]["AnamnesisWrite"];
export type ApiAppointment = components["schemas"]["Appointment"];
export type ApiAppointmentWrite = components["schemas"]["AppointmentWrite"];
export type ApiDashboard = components["schemas"]["Dashboard"];
export type ApiHearingAid = components["schemas"]["HearingAid"];
export type ApiHearingAidWrite = components["schemas"]["HearingAidWrite"];
export type ApiStaffSession = components["schemas"]["StaffSession"];
export type ApiTimelineEvent = components["schemas"]["TimelineEvent"];
export type ApiTrial = components["schemas"]["Trial"];
export type ApiTrialWrite = components["schemas"]["TrialWrite"];
export type ApiVoucher = components["schemas"]["Voucher"];
export type ClientQuery = NonNullable<paths["/clients/"]["get"]["parameters"]["query"]>;
export type AppointmentQuery = NonNullable<paths["/appointments/"]["get"]["parameters"]["query"]>;
export type TrialQuery = NonNullable<paths["/trials/"]["get"]["parameters"]["query"]>;
export type VoucherQuery = NonNullable<paths["/vouchers/"]["get"]["parameters"]["query"]>;

const v1 = "/api/v1";

async function csrfHeaders(idempotent = false): Promise<Record<string, string>> {
  await requestAdminApi<components["schemas"]["CsrfResponse"]>(`${v1}/auth/csrf/`);
  return {
    ...(idempotent ? { "Idempotency-Key": `web-${crypto.randomUUID()}` } : {}),
  };
}

async function mutate<T>(path: string, method: "POST" | "PATCH", value?: unknown, idempotent = false): Promise<T> {
  const headers = await csrfHeaders(idempotent);
  return requestAdminApi<T>(path, {
    method,
    headers,
    ...(value === undefined ? {} : { body: JSON.stringify(value) }),
  });
}

function queryString(input: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) if (value !== undefined && value !== "") params.set(key, String(value));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export const djangoAdminApi = {
  auth: {
    csrf: () => requestAdminApi<components["schemas"]["CsrfResponse"]>(`${v1}/auth/csrf/`),
    session: () => requestAdminApi<ApiStaffSession>(`${v1}/auth/session/`),
    async login(credentials: components["schemas"]["LoginRequest"]) {
      const headers = await csrfHeaders();
      return requestAdminApi<ApiStaffSession>(`${v1}/auth/login/`, { method: "POST", headers, body: JSON.stringify(credentials) });
    },
    async logout() {
      return mutate<void>(`${v1}/auth/logout/`, "POST", {});
    },
  },
  dashboard: {
    get: () => requestAdminApi<ApiDashboard>(`${v1}/dashboard/`),
  },
  clients: {
    list: (query: ClientQuery = {}) => requestAdminApi<ApiClientPage>(`${v1}/clients/${queryString(query)}`),
    get: (clientId: number) => requestAdminApi<ApiClient>(`${v1}/clients/${clientId}/`),
    async create(value: components["schemas"]["ClientWrite"]) {
      return mutate<ApiClient>(`${v1}/clients/`, "POST", value, true);
    },
    async update(clientId: number, value: components["schemas"]["ClientWrite"]) {
      return mutate<ApiClient>(`${v1}/clients/${clientId}/`, "PATCH", value);
    },
    anamneses: {
      list: (clientId: number) => requestAdminApi<components["schemas"]["AnamnesisPage"]>(`${v1}/clients/${clientId}/anamneses/`),
      create: (clientId: number, value: ApiAnamnesisWrite) => mutate<ApiAnamnesis>(`${v1}/clients/${clientId}/anamneses/`, "POST", value, true),
    },
    hearingAids: {
      list: (clientId: number) => requestAdminApi<components["schemas"]["HearingAidPage"]>(`${v1}/clients/${clientId}/hearing-aids/`),
      create: (clientId: number, value: ApiHearingAidWrite) => mutate<ApiHearingAid>(`${v1}/clients/${clientId}/hearing-aids/`, "POST", value, true),
    },
    timeline: {
      get: (clientId: number) => requestAdminApi<components["schemas"]["TimelinePage"]>(`${v1}/clients/${clientId}/timeline/`),
    },
  },
  appointments: {
    list: (query: AppointmentQuery = {}) => requestAdminApi<components["schemas"]["AppointmentPage"]>(`${v1}/appointments/${queryString(query)}`),
    create: (value: ApiAppointmentWrite) => mutate<ApiAppointment>(`${v1}/appointments/`, "POST", value, true),
    update: (appointmentId: number, value: { status?: "completed" | "cancelled" | "no_show"; internalNote?: string | null }) => mutate<ApiAppointment>(`${v1}/appointments/${appointmentId}/`, "PATCH", value),
  },
  trials: {
    list: (query: TrialQuery = {}) => requestAdminApi<components["schemas"]["TrialPage"]>(`${v1}/trials/${queryString(query)}`),
    create: (value: ApiTrialWrite) => mutate<ApiTrial>(`${v1}/trials/`, "POST", value, true),
    update: (trialId: number, value: { status?: "active" | "returned" | "purchased" | "cancelled"; notes?: string | null }) => mutate<ApiTrial>(`${v1}/trials/${trialId}/`, "PATCH", value),
    convertToPurchase: (trialId: number, value: components["schemas"]["TrialPurchaseWrite"]) => mutate<components["schemas"]["TrialPurchaseResult"]>(`${v1}/trials/${trialId}/convert-to-purchase/`, "POST", value, true),
  },
  vouchers: {
    list: (query: VoucherQuery = {}) => requestAdminApi<components["schemas"]["VoucherPage"]>(`${v1}/vouchers/${queryString(query)}`),
    async redeem(voucherId: number) {
      return mutate<ApiVoucher>(`${v1}/vouchers/${voucherId}/redeem/`, "POST", {}, true);
    },
  },
} as const;
