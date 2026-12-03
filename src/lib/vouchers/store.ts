import "server-only";

import { randomBytes } from "node:crypto";
import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

export const VOUCHER_AMOUNT_MDL = 1000;
export const VOUCHER_EXPIRY_DATE = "2027-01-30";
export const VOUCHER_DATA_DELETE_AFTER = "2027-01-31";

export type VoucherState = "pending" | "valid" | "redeemed" | "expired" | "cancelled";
export type Voucher = {
  id: number;
  publicId: string;
  code: string;
  customerName: string;
  amountMdl: number;
  expiresOn: string;
  state: VoucherState;
  appointmentDate: string;
  appointmentTime: string;
  createdAt: string;
  redeemedAt: string | null;
  redeemedBy: string | null;
};
export type VoucherListState = "all" | VoucherState;
export type VoucherListItem = Omit<Voucher, "publicId">;
export type VoucherListPage = {
  items: VoucherListItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

type VoucherInput = {
  requestId: string;
  appointmentId: string;
  name: string;
  appointmentDate: string;
  appointmentTime: string;
};

type VoucherRow = RowDataPacket & {
  id: number;
  public_id: string;
  code: string;
  customer_name: string;
  amount_mdl: number;
  expires_on: string;
  status: "pending" | "valid" | "redeemed" | "cancelled";
  appointment_date: string;
  appointment_time: string;
  created_at: Date | string;
  redeemed_at: Date | string | null;
  redeemed_by: string | null;
};
type VoucherListRow = RowDataPacket & {
  id: number;
  code: string;
  customer_name: string;
  amount_mdl: number;
  expires_on: string;
  status: VoucherRow["status"];
  appointment_date: string;
  appointment_time: string;
  created_at: Date | string;
  redeemed_at: Date | string | null;
  redeemed_by: string | null;
};

let pool: Pool | undefined;

export class VoucherStoreConfigurationError extends Error {
  constructor(readonly missing: readonly string[]) {
    super("Voucher database is not configured");
    this.name = "VoucherStoreConfigurationError";
  }
}

export class VoucherRequestConflictError extends Error {
  constructor() {
    super("This booking request is already associated with another voucher");
    this.name = "VoucherRequestConflictError";
  }
}

function getPool(): Pool {
  const host = process.env.VOUCHER_DB_HOST?.trim();
  const database = process.env.VOUCHER_DB_NAME?.trim();
  const user = process.env.VOUCHER_DB_USER?.trim();
  const password = process.env.VOUCHER_DB_PASSWORD;
  const missing = [
    !host && "VOUCHER_DB_HOST",
    !database && "VOUCHER_DB_NAME",
    !user && "VOUCHER_DB_USER",
    !password && "VOUCHER_DB_PASSWORD",
  ].filter((name): name is string => Boolean(name));
  if (missing.length) throw new VoucherStoreConfigurationError(missing);

  if (!pool) {
    pool = mysql.createPool({
      host,
      port: Number(process.env.VOUCHER_DB_PORT || 3306),
      database,
      user,
      password,
      charset: "utf8mb4",
      connectionLimit: 3,
      enableKeepAlive: true,
      decimalNumbers: true,
      dateStrings: true,
      timezone: "Z",
    });
  }
  return pool;
}

export async function checkVoucherStore(): Promise<void> {
  await getPool().query("SELECT 1");
}

export function getVoucherDatabasePool(): Pool {
  return getPool();
}

export async function createOrGetPendingVoucher(input: VoucherInput): Promise<Voucher> {
  const db = getPool();
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [existingRows] = await connection.execute<VoucherRow[]>(
      "SELECT * FROM volmer_vouchers WHERE booking_request_id = ? FOR UPDATE",
      [input.requestId],
    );
    if (existingRows[0]) {
      const existing = existingRows[0];
      if (
        existing.appointment_date !== input.appointmentDate
        || existing.appointment_time !== input.appointmentTime
        || existing.customer_name !== input.name
      ) throw new VoucherRequestConflictError();
      await connection.commit();
      return toVoucher(existing);
    }

    const publicId = randomBytes(32).toString("base64url");
    const code = makeVoucherCode();
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO volmer_vouchers
        (booking_request_id, appointment_id, public_id, code, customer_name,
         appointment_date, appointment_time, amount_mdl, expires_on, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [input.requestId, input.appointmentId, publicId, code, input.name,
        input.appointmentDate, input.appointmentTime,
        VOUCHER_AMOUNT_MDL, VOUCHER_EXPIRY_DATE],
    );
    const [rows] = await connection.execute<VoucherRow[]>("SELECT * FROM volmer_vouchers WHERE id = ?", [result.insertId]);
    await connection.commit();
    if (!rows[0]) throw new Error("Voucher insert could not be read back");
    return toVoucher(rows[0]);
  } catch (error) {
    await connection.rollback();
    if (isDuplicateKey(error)) {
      const [rows] = await db.execute<VoucherRow[]>("SELECT * FROM volmer_vouchers WHERE booking_request_id = ?", [input.requestId]);
      if (rows[0]) {
        const existing = rows[0];
        if (existing.appointment_date !== input.appointmentDate || existing.appointment_time !== input.appointmentTime || existing.customer_name !== input.name) {
          throw new VoucherRequestConflictError();
        }
        return toVoucher(existing);
      }
      throw new VoucherRequestConflictError();
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function activateVoucher(requestId: string): Promise<{ voucher: Voucher; activated: boolean }> {
  const db = getPool();
  const [result] = await db.execute<ResultSetHeader>("UPDATE volmer_vouchers SET status = 'valid' WHERE booking_request_id = ? AND status = 'pending'", [requestId]);
  const [rows] = await db.execute<VoucherRow[]>("SELECT * FROM volmer_vouchers WHERE booking_request_id = ?", [requestId]);
  if (!rows[0] || (rows[0].status !== "valid" && rows[0].status !== "redeemed")) throw new Error("Voucher could not be activated");
  return { voucher: toVoucher(rows[0]), activated: result.affectedRows === 1 };
}

export async function cancelPendingVoucher(requestId: string): Promise<void> {
  await getPool().execute("UPDATE volmer_vouchers SET status = 'cancelled', appointment_id = NULL WHERE booking_request_id = ? AND status = 'pending'", [requestId]);
}

export async function getVoucherByPublicId(publicId: string): Promise<Voucher | null> {
  await purgeVoucherDataIfRetentionEnded();
  const [rows] = await getPool().execute<VoucherRow[]>("SELECT * FROM volmer_vouchers WHERE public_id = ? LIMIT 1", [publicId]);
  return rows[0] ? toVoucher(rows[0]) : null;
}

export async function getVoucherByCode(code: string): Promise<Voucher | null> {
  await purgeVoucherDataIfRetentionEnded();
  const [rows] = await getPool().execute<VoucherRow[]>("SELECT * FROM volmer_vouchers WHERE code = ? LIMIT 1", [normalizeVoucherCode(code)]);
  return rows[0] ? toVoucher(rows[0]) : null;
}

export async function listVouchers(input: {
  page: number;
  pageSize: number;
  state: VoucherListState;
}): Promise<VoucherListPage> {
  const { page, pageSize, state } = input;
  if (!Number.isSafeInteger(page) || page < 1 || page > 1_000_000) throw new Error("Invalid voucher page");
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 50) throw new Error("Invalid voucher page size");
  if (!["all", "pending", "valid", "redeemed", "expired", "cancelled"].includes(state)) {
    throw new Error("Invalid voucher state filter");
  }

  await purgeVoucherDataIfRetentionEnded();
  const today = dateInChisinau(new Date());
  let where = "";
  const values: Array<string | number> = [];
  if (state === "expired") {
    where = "WHERE status = 'valid' AND expires_on < ?";
    values.push(today);
  } else if (state === "valid") {
    where = "WHERE status = 'valid' AND expires_on >= ?";
    values.push(today);
  } else if (state !== "all") {
    where = "WHERE status = ?";
    values.push(state);
  }
  const db = getPool();
  const [countRows] = await db.execute<(RowDataPacket & { total: number | string })[]>(
    `SELECT COUNT(*) AS total FROM volmer_vouchers ${where}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);
  const pageCount = Math.ceil(total / pageSize);
  const actualPage = pageCount === 0 ? 1 : Math.min(page, pageCount);
  const offset = (actualPage - 1) * pageSize;
  const [rows] = await db.execute<VoucherListRow[]>(
    `SELECT id, code, customer_name, amount_mdl, expires_on, status,
            appointment_date, appointment_time, created_at, redeemed_at, redeemed_by
     FROM volmer_vouchers ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...values, pageSize, offset],
  );
  const items = rows.map(toVoucherListItem);
  return { items, total, page: actualPage, pageSize, pageCount };
}

export async function purgeVoucherDataIfRetentionEnded(now = new Date()): Promise<number> {
  if (dateInChisinau(now) < VOUCHER_DATA_DELETE_AFTER) return 0;
  const [result] = await getPool().execute<ResultSetHeader>("DELETE FROM volmer_vouchers");
  return result.affectedRows;
}

export async function redeemVoucher(code: string, staffUser: string): Promise<{ voucher: Voucher | null; redeemed: boolean }> {
  const db = getPool();
  const today = dateInChisinau(new Date());
  const [result] = await db.execute<ResultSetHeader>(
    `UPDATE volmer_vouchers
     SET status = 'redeemed', redeemed_at = UTC_TIMESTAMP(), redeemed_by = ?
     WHERE code = ? AND status = 'valid' AND expires_on >= ?`,
    [staffUser, normalizeVoucherCode(code), today],
  );
  const voucher = await getVoucherByCode(code);
  return { voucher, redeemed: result.affectedRows === 1 };
}

export function normalizeVoucherCode(value: string): string {
  const compact = value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = compact.startsWith("VOL") ? compact.slice(3) : compact;
  return body.length === 10 ? `VOL-${body.slice(0, 5)}-${body.slice(5)}` : `VOL-${body}`;
}

export function isVoucherExpired(expiresOn: string, now = new Date()): boolean {
  return dateInChisinau(now) > expiresOn;
}

export function isVoucherCampaignOpen(now = new Date()): boolean {
  return dateInChisinau(now) <= VOUCHER_EXPIRY_DATE;
}

function dateInChisinau(instant: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Chisinau",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function makeVoucherCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(10);
  const body = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  return `VOL-${body.slice(0, 5)}-${body.slice(5)}`;
}

function toVoucher(row: VoucherRow): Voucher {
  const expiresOn = String(row.expires_on).slice(0, 10);
  const state: VoucherState = row.status === "valid" && isVoucherExpired(expiresOn) ? "expired" : row.status;
  return {
    id: row.id,
    publicId: row.public_id,
    code: row.code,
    customerName: row.customer_name,
    amountMdl: Number(row.amount_mdl),
    expiresOn,
    state,
    appointmentDate: String(row.appointment_date).slice(0, 10),
    appointmentTime: String(row.appointment_time).slice(0, 5),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    redeemedAt: row.redeemed_at instanceof Date ? row.redeemed_at.toISOString() : row.redeemed_at ? String(row.redeemed_at) : null,
    redeemedBy: row.redeemed_by,
  };
}

function toVoucherListItem(row: VoucherListRow): VoucherListItem {
  const expiresOn = String(row.expires_on).slice(0, 10);
  const state: VoucherState = row.status === "valid" && isVoucherExpired(expiresOn) ? "expired" : row.status;
  return {
    id: Number(row.id),
    code: row.code,
    customerName: row.customer_name,
    amountMdl: Number(row.amount_mdl),
    expiresOn,
    state,
    appointmentDate: String(row.appointment_date).slice(0, 10),
    appointmentTime: String(row.appointment_time).slice(0, 5),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    redeemedAt: row.redeemed_at instanceof Date ? row.redeemed_at.toISOString() : row.redeemed_at ? String(row.redeemed_at) : null,
    redeemedBy: row.redeemed_by,
  };
}

function isDuplicateKey(error: unknown): boolean {
  return !!error && typeof error === "object" && "code" in error && (error as { code?: unknown }).code === "ER_DUP_ENTRY";
}
