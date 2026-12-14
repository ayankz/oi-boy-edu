"use client";

import { useTranslations } from "@/shared/i18n";
export default function Loading() {
  const t = useTranslations();
  return <p role="status">{t("Loading course content…")}</p>;
}
