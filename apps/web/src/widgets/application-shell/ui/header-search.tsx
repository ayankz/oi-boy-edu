"use client";

import { useTranslations } from "@/shared/i18n";

import { usePathname } from "next/navigation";
import { SearchInput } from "@/shared/ui";

export function HeaderSearch() {
  const t = useTranslations();
  const pathname = usePathname();
  if (!/^\/courses\/[^/]+\/?$/.test(pathname)) return null;
  return <form role="search" action="/courses" className="hidden w-full max-w-md lg:block">
    <SearchInput label={t("Search courses and lessons")} name="q" placeholder={t("Search courses and lessons…")} />
  </form>;
}
