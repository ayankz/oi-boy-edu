"use client";

import { useTranslations } from "@/shared/i18n";
import { PaperCard } from "@/shared/ui";

export default function LoadingCatalog() {
  const t = useTranslations();
  return <PaperCard><p role="status">{t("Loading courses…")}</p></PaperCard>;
}
