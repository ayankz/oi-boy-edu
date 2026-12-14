"use client";

import { useTranslations } from "@/shared/i18n";

import { OiButton, PaperCard } from "@/shared/ui";

export default function CatalogError({ retry }: { retry: () => void }) {
  const t = useTranslations();
  return <PaperCard>
    <h1 className="font-headline text-headline-md">{t("Courses unavailable")}</h1>
    <p role="alert" className="my-3">{t("The course catalog could not be loaded.")}</p>
    <OiButton onClick={retry}>{t("Try again")}</OiButton>
  </PaperCard>;
}
