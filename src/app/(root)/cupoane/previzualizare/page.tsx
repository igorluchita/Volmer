import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VoucherGiftCard } from "@/components/vouchers/VoucherGiftCard";
import type { Voucher } from "@/lib/vouchers/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Previzualizare voucher | Volmer",
  robots: { index: false, follow: false, noarchive: true },
};

export default function VoucherPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  const sampleVoucher: Voucher = {
    id: 0,
    publicId: "local-preview-only",
    code: "VOL-7KQ2M-9DX4P",
    customerName: "Andrei Popescu",
    amountMdl: 1000,
    expiresOn: "2027-01-30",
    state: "valid",
    appointmentDate: "2026-12-08",
    appointmentTime: "14:30",
    createdAt: "2026-12-01T12:00:00.000Z",
    redeemedAt: null,
    redeemedBy: null,
  };

  return <main className="voucher-page" lang="ro">
    <div className="voucher-shell voucher-premium-shell">
      <p className="voucher-preview-banner">PREVIZUALIZARE LOCALĂ · DATE DEMONSTRATIVE</p>
      <VoucherGiftCard voucher={sampleVoucher} locale="ro" />
    </div>
  </main>;
}
