import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import type { StaffRole } from "@/lib/admin/permissions";

export const VOUCHER_STAFF_COOKIE = "volmer_admin_session";
const SESSION_SECONDS = 8 * 60 * 60;

export type { StaffRole } from "@/lib/admin/permissions";
export type StaffIdentity = { username: string; role: StaffRole };
type StaffAccount = StaffIdentity & { password: string };

function sessionSecret(): string {
  return process.env.VOUCHER_STAFF_SESSION_SECRET ?? "";
}

function accountFromEnv(role: StaffRole, usernameKey: string, passwordKey: string): StaffAccount | null | undefined {
  const username = process.env[usernameKey]?.trim() ?? "";
  const password = process.env[passwordKey] ?? "";
  if (!username && !password) return undefined;
  if (!username || !password) return null;
  return { role, username, password };
}

function configuredAccounts(): StaffAccount[] | null {
  const sysadmin = accountFromEnv("sysadmin", "VOUCHER_SYSADMIN_USERNAME", "VOUCHER_SYSADMIN_PASSWORD");
  const admin = accountFromEnv("admin", "VOUCHER_STAFF_USERNAME", "VOUCHER_STAFF_PASSWORD");
  const hasNewAcusticSettings = Boolean(process.env.VOUCHER_ACUSTIC_USERNAME?.trim() || process.env.VOUCHER_ACUSTIC_PASSWORD);
  const acustic = hasNewAcusticSettings
    ? accountFromEnv("acustic", "VOUCHER_ACUSTIC_USERNAME", "VOUCHER_ACUSTIC_PASSWORD")
    : accountFromEnv("acustic", "VOUCHER_AUDIOLOGIST_USERNAME", "VOUCHER_AUDIOLOGIST_PASSWORD");
  const reception = accountFromEnv("reception", "VOUCHER_RECEPTION_USERNAME", "VOUCHER_RECEPTION_PASSWORD");
  const accounts = [sysadmin, admin, acustic, reception];
  if (accounts.some((account) => account === null)) return null;
  const configured = accounts.filter((account): account is StaffAccount => Boolean(account));
  if (!configured.length) return null;
  const usernames = configured.map((account) => account.username.toLocaleLowerCase("en-US"));
  if (new Set(usernames).size !== usernames.length) return null;
  return configured;
}

export function voucherStaffConfigured(): boolean {
  return Boolean(configuredAccounts() && sessionSecret().length >= 32);
}

export function verifyStaffCredentials(username: string, password: string): StaffIdentity | null {
  const accounts = configuredAccounts();
  if (!accounts || sessionSecret().length < 32) return null;
  for (const account of accounts) {
    if (constantTimeEqual(username.trim(), account.username) && constantTimeEqual(password, account.password)) {
      return { username: account.username, role: account.role };
    }
  }
  return null;
}

export function voucherStaffAccountConfigured(): boolean {
  return Boolean(configuredAccounts()?.length && sessionSecret().length >= 32);
}

export function createStaffSession(identity: StaffIdentity): { value: string; maxAge: number } {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const username = Buffer.from(identity.username).toString("base64url");
  const account = configuredAccounts()?.find((candidate) => candidate.role === identity.role && candidate.username === identity.username);
  if (!account) throw new Error("Staff account is not configured");
  const payload = `${username}.${identity.role}.${expiresAt}.${credentialVersion(account)}`;
  return { value: `${payload}.${sign(payload)}`, maxAge: SESSION_SECONDS };
}

export function readStaffSession(value: string | undefined): (StaffIdentity & { expiresAt: number }) | null {
  if (!value || !voucherStaffConfigured()) return null;
  const parts = value.split(".");
  if (parts.length !== 5) return null;
  const [encodedUsername, role, expiryText, version, signature] = parts;
  if (role !== "sysadmin" && role !== "admin" && role !== "acustic" && role !== "reception") return null;
  const expiresAt = Number(expiryText);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) return null;
  const payload = `${encodedUsername}.${role}.${expiryText}.${version}`;
  if (!constantTimeEqual(signature, sign(payload))) return null;

  let username: string;
  try {
    username = Buffer.from(encodedUsername, "base64url").toString("utf8");
  } catch {
    return null;
  }
  const account = configuredAccounts()?.find((candidate) => candidate.role === role);
  return account && constantTimeEqual(username, account.username) && constantTimeEqual(version, credentialVersion(account))
    ? { username, role, expiresAt }
    : null;
}

function credentialVersion(account: StaffAccount): string {
  return createHmac("sha256", sessionSecret())
    .update(`${account.role}\0${account.username}\0${account.password}`)
    .digest("base64url");
}

function sign(value: string): string {
  return createHmac("sha256", sessionSecret()).update(value).digest("base64url");
}

function constantTimeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
