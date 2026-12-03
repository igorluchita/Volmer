"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

type VoucherLocale = "ro" | "ru";
type LookupResult = { code: string; state: "pending" | "valid" | "redeemed" | "expired" | "cancelled"; amountMdl: number; expiresOn: string };

const copy = {
  ro: {
    title: "Verificați voucherul", intro: "Introduceți codul voucherului pentru a-i verifica valabilitatea.", code: "Codul voucherului", placeholder: "VOL-XXXXX-XXXXX", submit: "Verificați voucherul", loading: "Se verifică…", notFound: "Nu am găsit un voucher cu acest cod.", serviceError: "Verificarea nu este disponibilă momentan. Încercați din nou.", rateLimit: "Prea multe încercări. Așteptați câteva minute.", amount: "Reducere la aparate auditive", expiry: "Valabil până la", state: { pending: "Se procesează", valid: "Valid", redeemed: "Folosit", expired: "Expirat", cancelled: "Anulat" }, promo: "Voucherul oferă o reducere de 1.000 MDL la achiziția aparatelor auditive și este valabil până la 30 ianuarie 2027 inclusiv.", staff: "Acces pentru personal",
  },
  ru: {
    title: "Проверить ваучер", intro: "Введите код ваучера, чтобы проверить его действительность.", code: "Код ваучера", placeholder: "VOL-XXXXX-XXXXX", submit: "Проверить ваучер", loading: "Проверяем…", notFound: "Ваучер с таким кодом не найден.", serviceError: "Проверка сейчас недоступна. Попробуйте позже.", rateLimit: "Слишком много попыток. Подождите несколько минут.", amount: "Скидка на слуховые аппараты", expiry: "Действителен до", state: { pending: "Обрабатывается", valid: "Действителен", redeemed: "Использован", expired: "Истёк", cancelled: "Отменён" }, promo: "Ваучер даёт скидку 1 000 MDL при покупке слуховых аппаратов и действует по 30 января 2027 года включительно.", staff: "Вход для сотрудников",
  },
} as const;

export function VoucherLookup({ locale = "ro" }: { locale?: VoucherLocale }) {
  const t = copy[locale];
  const [code, setCode] = useState("");
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/vouchers/check/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await response.json() as { error?: string } & Partial<LookupResult>;
      if (!response.ok) {
        setError(data.error === "not_found" ? t.notFound : data.error === "rate_limited" ? t.rateLimit : t.serviceError);
      } else {
        setResult(data as LookupResult);
      }
    } catch {
      setError(t.serviceError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="voucher-card" aria-labelledby="voucher-lookup-title">
      <h1 id="voucher-lookup-title">{t.title}</h1>
      <p>{t.intro}</p>
      <form onSubmit={submit} className="voucher-form">
        <label htmlFor="voucher-code">{t.code}</label>
        <input id="voucher-code" name="code" autoComplete="off" autoCapitalize="characters" maxLength={40} placeholder={t.placeholder} value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} required />
        <button className="voucher-primary" type="submit" disabled={loading}>{loading ? t.loading : t.submit}</button>
      </form>
      {error && <p className="voucher-message is-error" role="alert">{error}</p>}
      {result && <div className={`voucher-result is-${result.state}`} role="status" aria-live="polite">
        <strong>{t.state[result.state]}</strong>
        <span>{t.amount}: {result.amountMdl.toLocaleString(locale === "ru" ? "ru-MD" : "ro-MD")} MDL</span>
        <span>{t.expiry}: {new Intl.DateTimeFormat(locale === "ru" ? "ru-MD" : "ro-MD", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Chisinau" }).format(new Date(`${result.expiresOn}T12:00:00Z`))}</span>
      </div>}
      <p className="voucher-footnote">{t.promo}</p>
      <Link className="voucher-staff-link" href="/volmeradmin/validare/">{t.staff}</Link>
    </section>
  );
}
