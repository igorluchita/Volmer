import type { Metadata } from "next";
import Link from "next/link";
import { VoucherLookup } from "@/components/vouchers/VoucherLookup";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Verificare voucher | Volmer",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const locale = lang === "ru" ? "ru" : "ro";
  return <main className="voucher-page" lang={locale}>
    <div className="voucher-shell">
      <Link className="voucher-brand" href={`/${locale}/`}>VOLMER <span>CHIȘINĂU</span></Link>
      <VoucherLookup locale={locale} />
      <footer className="voucher-page-footer"><Link href="/ro/">Volmer.md</Link><span>·</span><Link href="/cupoane/?lang=ro">RO</Link><Link href="/cupoane/?lang=ru">RU</Link></footer>
    </div>
  </main>;
}
