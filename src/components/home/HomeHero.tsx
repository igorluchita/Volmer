import Image from "next/image";
import { CalendarDays, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";

export async function HomeHero() {
  const t = await getTranslations("HomePage.hero");

  return (
    <section className="hp-hero hp-hero-home hp-container" aria-labelledby="home-hero-title">
      <div className="hp-hero-home-visual">
        <Image
          className="hp-hero-home-image"
          src="/images/homepage/holiday-voucher-hero-v4.webp"
          alt={t("imageAlt")}
          fill
          priority
          sizes="(max-width: 760px) calc(100vw - 24px), min(1180px, calc(100vw - 48px))"
        />
        <div className="hp-hero-home-copy">
          <div className="hp-hero-home-message">
            <h1 id="home-hero-title">
              <span>{t("campaignTitleLine1")}</span>{" "}
              <span>{t("campaignTitleLine2")}</span>
            </h1>
            <p>{t("campaignSubtitle")}</p>
            <span className="hp-hero-home-rule" aria-hidden="true" />
          </div>
          <div className="hp-hero-home-voucher">
            <p className="hp-hero-home-voucher-label">{t("voucherLabel")}</p>
            <p className="hp-hero-home-voucher-amount">{t("voucherAmount")}</p>
            <p className="hp-hero-home-voucher-purpose">{t("voucherPurpose")}</p>
            <p className="hp-hero-home-voucher-validity">
              <CalendarDays size={15} aria-hidden="true" />
              {t("voucherValidity")}
            </p>
          </div>
        </div>
      </div>
      <div className="hp-hero-home-actions">
        <a className="hp-button hp-button-primary" href="#booking-form">
          <CalendarDays size={19} aria-hidden="true" />
          {t("primaryCta")}
        </a>
        <a className="hp-button hp-button-secondary" href={`tel:${siteConfig.phoneInternational}`}>
          <Phone size={18} aria-hidden="true" />
          {t("secondaryCta")}
        </a>
      </div>
    </section>
  );
}
