export type StaffRole = "sysadmin" | "admin" | "acustic" | "reception";

export type StaffPermission =
  | "dashboard.full"
  | "dashboard.reception"
  | "appointments.view"
  | "appointments.update"
  | "clients.view"
  | "clients.manage"
  | "clients.notes"
  | "trials.view"
  | "trials.manage"
  | "vouchers.validate"
  | "system.technical";

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  sysadmin: "SYSAdmin",
  admin: "Admin",
  acustic: "Acustic",
  reception: "Reception",
};

const permissions: Record<StaffRole, readonly StaffPermission[]> = {
  sysadmin: [
    "dashboard.full", "dashboard.reception", "appointments.view", "appointments.update",
    "clients.view", "clients.manage", "clients.notes", "trials.view", "trials.manage",
    "vouchers.validate", "system.technical",
  ],
  admin: [
    "dashboard.full", "dashboard.reception", "appointments.view", "appointments.update",
    "clients.view", "clients.manage", "clients.notes", "trials.view", "trials.manage",
    "vouchers.validate",
  ],
  acustic: [
    "dashboard.full", "dashboard.reception", "appointments.view", "appointments.update",
    "clients.view", "clients.manage", "clients.notes", "trials.view", "trials.manage",
  ],
  reception: [
    "dashboard.reception", "appointments.view", "appointments.update", "clients.view",
    "clients.manage", "vouchers.validate",
  ],
};

export function staffCan(role: StaffRole, permission: StaffPermission): boolean {
  return permissions[role].includes(permission);
}

export function canManageTrials(role: StaffRole): boolean {
  return staffCan(role, "trials.manage");
}

export function canViewClientNotes(role: StaffRole): boolean {
  return staffCan(role, "clients.notes");
}
