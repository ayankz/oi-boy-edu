"use client";

import { useTranslations } from "@/shared/i18n";

import Link from "next/link";

export default function CoursesError({ retry }: { retry: () => void }) {
  const t = useTranslations();
  return (
    <>
      <h1 className="text-xl font-semibold">{t("Course content unavailable")}</h1>
      <p role="alert">{t("Something went wrong while loading this page.")}</p>
      <button className="underline" type="button" onClick={retry}>{t("Try again")}</button>
      <p><Link className="underline" href="/">{t("Back to home")}</Link></p>
    </>
  );
}
