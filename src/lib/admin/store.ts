import "server-only";

import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { appointmentConfig } from "@/config/appointments";
import { dateInTimeZone } from "@/lib/appointments/availability";
import type { AppointmentInput } from "@/lib/appointments/validation";
import { classifyClient, isTrialDueSoon, type ClientCategory } from "@/lib/admin/client-domain";
import type { AdminAppointment, AdminClient, AdminDashboard, AdminSystemHealth, AdminTrial } from "@/lib/admin/contracts";
import { getVoucherDatabasePool } from "@/lib/vouchers/store";

export type { AdminAppointment, AdminClient, AdminDashboard, AdminSystemHealth, AdminTrial } from "@/lib/admin/contracts";

type ClientRow = RowDataPacket & {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
  email: string | null;
  preferred_locale: "ro" | "ru";
  notes: string | null;
  source: "website" | "manual";
  created_at: Date | string;
  updated_at: Date | string;
  consultation_count: number | string;
  purchase_count: number | string;
};

type AppointmentRow = RowDataPacket & {
  id: number;
  client_id: number | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  appointment_date: Date | string;
  appointment_time: string;
  appointment_for: "self" | "parent";
  status: AdminAppointment["status"];
  source: AdminAppointment["source"];
  internal_note: string | null;
};

type TrialRow = RowDataPacket & {
  id: number;
  client_id: number | null;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  device_brand: string;
  device_model: string;
  serial_number: string | null;
  trial_start_date: Date | string;
  trial_end_date: Date | string;
  status: AdminTrial["status"];
  notes: string | null;
  created_by: string;
};

export async function assertAdminStoreReady(): Promise<void> {
  const db = getVoucherDatabasePool();
  await db.execute("SELECT id FROM volmer_clients LIMIT 0");
  await db.execute("SELECT id FROM volmer_appointments LIMIT 0");
}

export async function getAdminSystemHealth(): Promise<AdminSystemHealth> {
  const tableSpecs: AdminSystemHealth["tables"] = [
    { key: "vouchers", label: "Vouchere", status: "unknown" },
    { key: "clients", label: "Clienți", status: "unknown" },
    { key: "appointments", label: "Programări", status: "unknown" },
    { key: "trials", label: "Aparate în probă", status: "unknown" },
  ];
  try {
    const db = getVoucherDatabasePool();
    const [versions] = await db.execute<RowDataPacket[]>("SELECT VERSION() AS version");
    for (const table of tableSpecs) {
      const tableName = `volmer_${table.key}`;
      try {
        await db.execute(`SELECT id FROM ${tableName} LIMIT 0`);
        table.status = "ready";
      } catch (error) {
        const code = error && typeof error === "object" && "code" in error ? String((error as { code?: unknown }).code) : "";
        table.status = code === "ER_NO_SUCH_TABLE" ? "missing" : "unknown";
      }
    }
    return {
      checkedAt: new Date().toISOString(),
      database: { status: "connected", version: String(versions[0]?.version ?? "Necunoscută") },
      tables: tableSpecs,
    };
  } catch {
    return {
      checkedAt: new Date().toISOString(),
      database: { status: "unavailable", version: null },
      tables: tableSpecs,
    };
  }
}

export async function saveOnlineAppointment(input: AppointmentInput, requestId: string, googleEventId: string): Promise<void> {
  const db = getVoucherDatabasePool();
  const connection = await db.getConnection();
  const [firstName, ...surname] = input.name.trim().split(/\s+/);
  const lastName = surname.join(" ");

  try {
    await connection.beginTransaction();
    const [clientRows] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM volmer_clients WHERE phone = ? AND first_name = ? AND last_name = ? LIMIT 1 FOR UPDATE",
      [input.phone, firstName, lastName],
    );
    let clientId = Number(clientRows[0]?.id);
    if (!clientId) {
      const [created] = await connection.execute<ResultSetHeader>(
        `INSERT INTO volmer_clients (first_name, last_name, phone, preferred_locale, source)
         VALUES (?, ?, ?, ?, 'website')`,
        [firstName, lastName, input.phone, input.locale],
      );
      clientId = created.insertId;
    } else {
      await connection.execute(
        "UPDATE volmer_clients SET preferred_locale = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        [input.locale, clientId],
      );
    }

    await connection.execute(
      `INSERT INTO volmer_appointments
        (client_id, google_event_id, booking_request_id, appointment_date, appointment_time, appointment_for, status, source)
       VALUES (?, ?, ?, ?, ?, ?, 'scheduled', 'website')
       ON DUPLICATE KEY UPDATE id = id`,
      [clientId, googleEventId, requestId, input.date, input.time, input.appointmentFor],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getAdminDashboard(now = new Date()): Promise<AdminDashboard> {
  const db = getVoucherDatabasePool();
  const today = dateInTimeZone(now, appointmentConfig.timeZone);
  const periodStart = shiftDate(today, -29);
  const nextWeek = shiftDate(today, 6);
  const [
    [appointmentCounts], [clientCounts], [voucherCounts], [trialCounts],
    [upcomingRows], [trialAlertRows],
  ] = await Promise.all([
    db.execute<RowDataPacket[]>(
      `SELECT
        SUM(appointment_date BETWEEN ? AND ? AND status <> 'cancelled') AS last_30_days,
        SUM(appointment_date BETWEEN ? AND ? AND status = 'scheduled') AS upcoming_7_days
       FROM volmer_appointments`,
      [periodStart, today, today, nextWeek],
    ),
    db.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total, SUM(created_at BETWEEN ? AND ?) AS new_30_days
       FROM volmer_clients`,
      [`${periodStart} 00:00:00`, `${today} 23:59:59`],
    ),
    db.execute<RowDataPacket[]>(
      `SELECT SUM(status <> 'cancelled') AS total,
        SUM(status = 'valid' AND expires_on >= ?) AS valid_count
       FROM volmer_vouchers`,
      [today],
    ),
    db.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS active_count,
        SUM(trial_end_date BETWEEN ? AND ?) AS due_soon
       FROM volmer_trials WHERE status = 'active'`,
      [today, nextWeek],
    ),
    db.execute<AppointmentRow[]>(
      `SELECT a.id, a.client_id, c.first_name, c.last_name, c.phone,
        a.appointment_date, a.appointment_time, a.appointment_for, a.status, a.source, a.internal_note
       FROM volmer_appointments a LEFT JOIN volmer_clients c ON c.id = a.client_id
       WHERE a.appointment_date BETWEEN ? AND ? AND a.status = 'scheduled'
       ORDER BY a.appointment_date, a.appointment_time LIMIT 8`,
      [today, nextWeek],
    ),
    db.execute<TrialRow[]>(
      `SELECT t.id, t.client_id, c.first_name, c.last_name, c.phone,
        t.device_brand, t.device_model, t.serial_number, t.trial_start_date,
        t.trial_end_date, t.status, t.notes, t.created_by
       FROM volmer_trials t LEFT JOIN volmer_clients c ON c.id = t.client_id
       WHERE t.status = 'active' AND t.trial_end_date BETWEEN ? AND ?
       ORDER BY t.trial_end_date, c.last_name, c.first_name LIMIT 10`,
      [today, nextWeek],
    ),
  ]);
  const trialAlertRowsTyped = trialAlertRows as TrialRow[];
  return {
    periodStart,
    today,
    appointments30d: Number(appointmentCounts[0]?.last_30_days ?? 0),
    upcomingAppointments7d: Number(appointmentCounts[0]?.upcoming_7_days ?? 0),
    clientsTotal: Number(clientCounts[0]?.total ?? 0),
    clientsNew30d: Number(clientCounts[0]?.new_30_days ?? 0),
    vouchersTotal: Number(voucherCounts[0]?.total ?? 0),
    vouchersValid: Number(voucherCounts[0]?.valid_count ?? 0),
    trialsActive: Number(trialCounts[0]?.active_count ?? 0),
    trialsDueSoon: Number(trialCounts[0]?.due_soon ?? 0),
    upcomingAppointments: upcomingRows.map(toAppointment),
    trialAlerts: trialAlertRowsTyped.filter((trial) => isTrialDueSoon(dateString(trial.trial_end_date), today)).map(toTrial),
  };
}

export async function listClients(search = "", category: ClientCategory | "all" = "all"): Promise<{ clients: AdminClient[]; counts: Record<ClientCategory, number> }> {
  const query = search.trim().slice(0, 100);
  const db = getVoucherDatabasePool();
  const [rows] = await db.execute<ClientRow[]>(
    `SELECT c.id, c.first_name, c.last_name, c.phone, c.email, c.preferred_locale, c.notes, c.source, c.created_at, c.updated_at,
       (SELECT COUNT(*) FROM volmer_appointments a WHERE a.client_id = c.id AND a.status = 'completed') AS consultation_count,
       (SELECT COUNT(*) FROM volmer_trials t WHERE t.client_id = c.id AND t.status = 'purchased') AS purchase_count
     FROM volmer_clients c
     WHERE (? = '' OR c.first_name LIKE ? OR c.last_name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)
       AND (? = 'all'
         OR (? = 'fitted' AND EXISTS(SELECT 1 FROM volmer_trials t WHERE t.client_id = c.id AND t.status = 'purchased'))
         OR (? = 'consulted' AND NOT EXISTS(SELECT 1 FROM volmer_trials t WHERE t.client_id = c.id AND t.status = 'purchased') AND EXISTS(SELECT 1 FROM volmer_appointments a WHERE a.client_id = c.id AND a.status = 'completed'))
         OR (? = 'unconsulted' AND NOT EXISTS(SELECT 1 FROM volmer_trials t WHERE t.client_id = c.id AND t.status = 'purchased') AND NOT EXISTS(SELECT 1 FROM volmer_appointments a WHERE a.client_id = c.id AND a.status = 'completed')))
     ORDER BY c.last_name, c.first_name LIMIT 200`,
    [query, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, category, category, category, category],
  );
  const [countRows] = await db.execute<RowDataPacket[]>(
    `SELECT
       SUM(signals.has_purchase = 1) AS fitted,
       SUM(signals.has_purchase = 0 AND signals.has_consultation = 1) AS consulted,
       SUM(signals.has_purchase = 0 AND signals.has_consultation = 0) AS unconsulted
     FROM (
       SELECT c.id,
         EXISTS(SELECT 1 FROM volmer_trials t WHERE t.client_id = c.id AND t.status = 'purchased') AS has_purchase,
         EXISTS(SELECT 1 FROM volmer_appointments a WHERE a.client_id = c.id AND a.status = 'completed') AS has_consultation
       FROM volmer_clients c
     ) AS signals`,
  );
  return {
    clients: rows.map(toClient),
    counts: {
      fitted: Number(countRows[0]?.fitted ?? 0),
      consulted: Number(countRows[0]?.consulted ?? 0),
      unconsulted: Number(countRows[0]?.unconsulted ?? 0),
    },
  };
}

export async function createClient(input: {
  firstName: string; lastName: string; phone: string; email: string | null;
  preferredLocale: "ro" | "ru"; notes: string | null;
}): Promise<number> {
  const [result] = await getVoucherDatabasePool().execute<ResultSetHeader>(
    `INSERT INTO volmer_clients (first_name, last_name, phone, email, preferred_locale, notes, source)
     VALUES (?, ?, ?, ?, ?, ?, 'manual')`,
    [input.firstName, input.lastName, input.phone, input.email, input.preferredLocale, input.notes],
  );
  return result.insertId;
}

export async function getClient(clientId: number): Promise<AdminClient | null> {
  const [rows] = await getVoucherDatabasePool().execute<ClientRow[]>(
    `SELECT c.id, c.first_name, c.last_name, c.phone, c.email, c.preferred_locale, c.notes, c.source, c.created_at, c.updated_at,
       (SELECT COUNT(*) FROM volmer_appointments a WHERE a.client_id = c.id AND a.status = 'completed') AS consultation_count,
       (SELECT COUNT(*) FROM volmer_trials t WHERE t.client_id = c.id AND t.status = 'purchased') AS purchase_count
     FROM volmer_clients c WHERE c.id = ? LIMIT 1`,
    [clientId],
  );
  return rows[0] ? toClient(rows[0]) : null;
}

export async function updateClient(clientId: number, input: {
  firstName: string; lastName: string; phone: string; email: string | null;
  preferredLocale: "ro" | "ru"; notes: string | null;
}): Promise<boolean> {
  const db = getVoucherDatabasePool();
  const [result] = await db.execute<ResultSetHeader>(
    `UPDATE volmer_clients SET first_name = ?, last_name = ?, phone = ?, email = ?,
      preferred_locale = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [input.firstName, input.lastName, input.phone, input.email, input.preferredLocale, input.notes, clientId],
  );
  if (result.affectedRows > 0) return true;
  const [rows] = await db.execute<RowDataPacket[]>("SELECT id FROM volmer_clients WHERE id = ? LIMIT 1", [clientId]);
  return rows.length > 0;
}

export async function getClientHistory(clientId: number, includeTrials = true): Promise<{ appointments: AdminAppointment[]; trials: AdminTrial[] }> {
  const db = getVoucherDatabasePool();
  const [appointments] = await db.execute<AppointmentRow[]>(
      `SELECT a.id, a.client_id, c.first_name, c.last_name, c.phone,
        a.appointment_date, a.appointment_time, a.appointment_for, a.status, a.source, a.internal_note
       FROM volmer_appointments a LEFT JOIN volmer_clients c ON c.id = a.client_id
       WHERE a.client_id = ? ORDER BY a.appointment_date DESC, a.appointment_time DESC LIMIT 100`,
      [clientId],
    );
  if (!includeTrials) return { appointments: appointments.map(toAppointment), trials: [] };
  const [trials] = await db.execute<TrialRow[]>(
      `SELECT t.id, t.client_id, c.first_name, c.last_name, c.phone,
        t.device_brand, t.device_model, t.serial_number, t.trial_start_date,
        t.trial_end_date, t.status, t.notes, t.created_by
       FROM volmer_trials t LEFT JOIN volmer_clients c ON c.id = t.client_id
       WHERE t.client_id = ? ORDER BY t.trial_start_date DESC LIMIT 50`,
      [clientId],
    );
  return { appointments: appointments.map(toAppointment), trials: trials.map(toTrial) };
}

export async function listAppointments(): Promise<AdminAppointment[]> {
  const today = dateInTimeZone(new Date(), appointmentConfig.timeZone);
  const [rows] = await getVoucherDatabasePool().execute<AppointmentRow[]>(
    `SELECT a.id, a.client_id, c.first_name, c.last_name, c.phone,
      a.appointment_date, a.appointment_time, a.appointment_for, a.status, a.source, a.internal_note
     FROM volmer_appointments a LEFT JOIN volmer_clients c ON c.id = a.client_id
     WHERE a.appointment_date >= ?
     ORDER BY (a.appointment_date >= ?) DESC,
       CASE WHEN a.appointment_date >= ? THEN a.appointment_date END ASC,
       CASE WHEN a.appointment_date < ? THEN a.appointment_date END DESC,
       a.appointment_time ASC LIMIT 300`,
    [shiftDate(today, -60), today, today, today],
  );
  return rows.map(toAppointment);
}

export async function setAppointmentStatus(id: number, status: "completed" | "no_show"): Promise<boolean> {
  const [result] = await getVoucherDatabasePool().execute<ResultSetHeader>(
    "UPDATE volmer_appointments SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'scheduled'",
    [status, id],
  );
  return result.affectedRows === 1;
}

export async function listTrials(status: "all" | AdminTrial["status"] = "all"): Promise<AdminTrial[]> {
  const [rows] = await getVoucherDatabasePool().execute<TrialRow[]>(
    `SELECT t.id, t.client_id, c.first_name, c.last_name, c.phone,
      t.device_brand, t.device_model, t.serial_number, t.trial_start_date,
      t.trial_end_date, t.status, t.notes, t.created_by
     FROM volmer_trials t LEFT JOIN volmer_clients c ON c.id = t.client_id
     WHERE ? = 'all' OR t.status = ?
     ORDER BY (t.status = 'active') DESC, t.trial_end_date, c.last_name LIMIT 300`,
    [status, status],
  );
  return rows.map(toTrial);
}

export async function createTrial(input: {
  clientId: number; deviceBrand: string; deviceModel: string; serialNumber: string | null;
  startDate: string; endDate: string; notes: string | null; createdBy: string;
}): Promise<number> {
  const [result] = await getVoucherDatabasePool().execute<ResultSetHeader>(
    `INSERT INTO volmer_trials
      (client_id, device_brand, device_model, serial_number, trial_start_date, trial_end_date, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.clientId, input.deviceBrand, input.deviceModel, input.serialNumber, input.startDate, input.endDate, input.notes, input.createdBy],
  );
  return result.insertId;
}

export async function updateTrial(id: number, input: { status: AdminTrial["status"]; notes?: string | null }): Promise<boolean> {
  const db = getVoucherDatabasePool();
  const [result] = await db.execute<ResultSetHeader>(
    "UPDATE volmer_trials SET status = ?, notes = COALESCE(?, notes), updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    [input.status, input.notes ?? null, id],
  );
  if (result.affectedRows > 0) return true;
  const [rows] = await db.execute<RowDataPacket[]>("SELECT id FROM volmer_trials WHERE id = ? LIMIT 1", [id]);
  return rows.length > 0;
}

function toClient(row: ClientRow): AdminClient {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    email: row.email,
    preferredLocale: row.preferred_locale,
    notes: row.notes,
    source: row.source,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    category: classifyClient({ completedConsultations: Number(row.consultation_count), purchaseCount: Number(row.purchase_count) }),
    consultationCount: Number(row.consultation_count),
    purchaseCount: Number(row.purchase_count),
  };
}

function toAppointment(row: AppointmentRow): AdminAppointment {
  return {
    id: Number(row.id),
    clientId: row.client_id === null ? null : Number(row.client_id),
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    appointmentDate: dateString(row.appointment_date),
    appointmentTime: String(row.appointment_time).slice(0, 5),
    appointmentFor: row.appointment_for,
    status: row.status,
    source: row.source,
    internalNote: row.internal_note,
  };
}

function toTrial(row: TrialRow): AdminTrial {
  return {
    id: Number(row.id),
    clientId: row.client_id === null ? null : Number(row.client_id),
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    deviceBrand: row.device_brand,
    deviceModel: row.device_model,
    serialNumber: row.serial_number,
    trialStartDate: dateString(row.trial_start_date),
    trialEndDate: dateString(row.trial_end_date),
    status: row.status,
    notes: row.notes,
    createdBy: row.created_by,
  };
}

function dateString(value: Date | string): string {
  return String(value).slice(0, 10);
}

function shiftDate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}
