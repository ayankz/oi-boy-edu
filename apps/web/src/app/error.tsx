"use client";

import { useTranslations } from "@/shared/i18n";

import { OiButton } from "@/shared/ui";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return <div className="space-y-4 p-6"><h1 className="font-headline text-headline-md">{t("Your study desk is unavailable")}</h1><p>{t("Please try loading it again.")}</p><OiButton onClick={reset}>{t("Try Again")}</OiButton></div>;
}
