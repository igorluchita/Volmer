import "server-only";

import Image from "next/image";
import QRCode from "qrcode";
import { CalendarDays, Gift, Snowflake } from "lucide-react";
import type { Voucher } from "@/lib/vouchers/store";

const copy = {
  ro: {
    heading: "Voucher cadou",
    subtitle: "pentru un auz mai bun",
    customer: "Nume client",
    amountLabel: "Valoare voucher · reducere la aparate auditive",
    winterRibbon: "Un dar special pentru sărbătorile de iarnă",
    note: "Volmer vă urează sărbători luminoase! Prezentați codul QR la achiziție. Reducerea poate fi folosită o singură dată.",
    issued: "Data emiterii",
    expires: "Data expirării",
    code: "Codul voucherului",
    qr: "Scanați pentru a verifica voucherul",
    valid: "VALID",
    pending: "SE PROCESEAZĂ",
    redeemed: "FOLOSIT",
    expired: "EXPIRAT",
    cancelled: "ANULAT",
  },
  ru: {
    heading: "Подарочный ваучер",
    subtitle: "для лучшего слуха",
    customer: "Имя клиента",
    amountLabel: "Сумма ваучера · скидка на слуховые аппараты",
    winterRibbon: "Особенный подарок к зимним праздникам",
    note: "Volmer желает вам светлых праздников! Предъявите QR-код при покупке. Скидку можно использовать один раз.",
    issued: "Дата выдачи",
    expires: "Дата окончания",
    code: "Код ваучера",
    qr: "Отсканируйте, чтобы проверить ваучер",
    valid: "ДЕЙСТВИТЕЛЕН",
    pending: "ОБРАБАТЫВАЕТСЯ",
    redeemed: "ИСПОЛЬЗОВАН",
    expired: "ИСТЁК",
    cancelled: "ОТМЕНЁН",
  },
} as const;

function formatVoucherDate(value: string, locale: "ro" | "ru") {
  const dateOnly = value.slice(0, 10);
  return new Intl.DateTimeFormat(locale === "ru" ? "ru-MD" : "ro-MD", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Europe/Chisinau",
  }).format(new Date(`${dateOnly}T12:00:00Z`));
}

export async function VoucherGiftCard({ voucher, locale }: { voucher: Voucher; locale: "ro" | "ru" }) {
  const t = copy[locale];
  // The QR payload is the exact voucher code entered or read by staff.
  const qrDataUrl = await QRCode.toDataURL(voucher.code, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 256,
    color: { dark: "#102b4e", light: "#ffffff" },
  });
  const stateLabel = t[voucher.state];

  return <article className={`voucher-card voucher-digital-card voucher-premium is-${voucher.state}`}>
    <div className="voucher-premium-frame" aria-hidden="true" />
    <span className={`voucher-digital-status is-${voucher.state}`}>{stateLabel}</span>
    <div className="voucher-premium-content">
      <header className="voucher-premium-header">
        <Image className="voucher-premium-logo" src="/logo-volmer-clean.png" width={420} height={110} priority alt="Volmer" />
        <span className="voucher-premium-location">CHIȘINĂU · AUDIOLOGIE</span>
        <div className="voucher-premium-title-rule"><span /></div>
        <h1>{t.heading}</h1>
        <div className="voucher-premium-giftline"><Gift size={22} strokeWidth={1.7} aria-hidden="true" /><span>{t.subtitle}</span><Gift size={22} strokeWidth={1.7} aria-hidden="true" /></div>
      </header>

      <section className="voucher-premium-recipient" aria-label={t.customer}>
        <span>{t.customer}:</span>
        <strong>{voucher.customerName}</strong>
      </section>

      <section className="voucher-premium-value" aria-label={t.amountLabel}>
        <span>{t.amountLabel}</span>
        <strong>{voucher.amountMdl.toLocaleString(locale === "ru" ? "ru-MD" : "ro-MD")} <small>MDL</small></strong>
      </section>

      <div className="voucher-premium-ribbon"><Snowflake size={23} aria-hidden="true" /><span>{t.winterRibbon}</span><Snowflake size={23} aria-hidden="true" /></div>
      <p className="voucher-premium-note">{t.note}</p>

      <div className="voucher-premium-bottom">
        <div className="voucher-premium-dates">
          <div className="voucher-premium-date">
            <CalendarDays size={25} aria-hidden="true" />
            <span>{t.issued}</span>
            <strong>{formatVoucherDate(voucher.createdAt, locale)}</strong>
          </div>
          <div className="voucher-premium-date">
            <CalendarDays size={25} aria-hidden="true" />
            <span>{t.expires}</span>
            <strong>{formatVoucherDate(voucher.expiresOn, locale)}</strong>
          </div>
        </div>
        <div className="voucher-premium-qr-block">
          <Image className="voucher-qr" src={qrDataUrl} width={256} height={256} unoptimized alt={`${locale === "ru" ? "QR-код ваучера" : "Cod QR voucher"} ${voucher.code}`} />
          <span className="voucher-qr-caption">{t.qr}</span>
          <span className="voucher-qr-caption voucher-premium-code-label">{t.code}</span>
          <strong className="voucher-number">{voucher.code}</strong>
        </div>
      </div>

      <Image className="voucher-premium-hearing-aid" src="/images/hearing-aids/generated-ric.png" width={420} height={280} alt="" aria-hidden="true" />
    </div>
  </article>;
}
