"use client";

import { useTranslations } from "@/shared/i18n";
export default function Loading() {
  const t = useTranslations();
  return <p role="status" className="p-6 font-exercise text-body-lg">{t("Loading your study desk…")}</p>;
}
