import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VoucherGiftCard } from "@/components/vouchers/VoucherGiftCard";
import { getVoucherByPublicId } from "@/lib/vouchers/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Voucher cadou | Volmer",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default async function VoucherPage({ params, searchParams }: {
  params: Promise<{ voucherId: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ voucherId }, { lang }] = await Promise.all([params, searchParams]);
  if (!/^[A-Za-z0-9_-]{40,48}$/.test(voucherId)) notFound();
  const locale = lang === "ru" ? "ru" : "ro";
  let voucher;
  try {
    voucher = await getVoucherByPublicId(voucherId);
  } catch {
    return <VoucherUnavailable locale={locale} />;
  }
  if (!voucher) notFound();

  return <main className="voucher-page" lang={locale}>
    <div className="voucher-shell voucher-premium-shell">
      <VoucherGiftCard voucher={voucher} locale={locale} />
      <footer className="voucher-page-footer"><Link href={`/${locale}/`}>Volmer.md</Link><span>·</span><Link href={`/cupoane/${encodeURIComponent(voucher.publicId)}/?lang=ro`}>RO</Link><Link href={`/cupoane/${encodeURIComponent(voucher.publicId)}/?lang=ru`}>RU</Link><span>·</span><Link className="voucher-premium-check" href={`/cupoane/?lang=${locale}`}>{locale === "ru" ? "Проверить ваучер" : "Verificați voucherul"}</Link></footer>
    </div>
  </main>;
}

function VoucherUnavailable({ locale }: { locale: "ro" | "ru" }) {
  const message = locale === "ru"
    ? "Не удалось загрузить ваучер. Попробуйте открыть эту страницу позже."
    : "Voucherul nu poate fi încărcat acum. Încercați să deschideți pagina din nou mai târziu.";
  return <main className="voucher-page" lang={locale}><div className="voucher-shell"><Link className="voucher-brand" href={`/${locale}/`}>VOLMER <span>CHIȘINĂU</span></Link><section className="voucher-card"><p className="voucher-message is-error" role="alert">{message}</p></section></div></main>;
}
