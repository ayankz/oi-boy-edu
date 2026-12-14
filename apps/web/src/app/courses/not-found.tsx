"use client";

import { useTranslations } from "@/shared/i18n";
import Link from "next/link";

export default function CourseContentNotFound() {
  const t = useTranslations();
  return (
    <>
      <h1 className="text-xl font-semibold">{t("Course content not found")}</h1>
      <Link className="underline" href="/courses">{t("Back to courses")}</Link>
    </>
  );
}
