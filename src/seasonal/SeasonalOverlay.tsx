"use client";

import dynamic from "next/dynamic";

const FestiveScene = dynamic(() => import("./FestiveScene"), { ssr: false });

export function SeasonalOverlay({ locale }: { locale: "ro" | "ru" }) {
  return <FestiveScene locale={locale} />;
}
