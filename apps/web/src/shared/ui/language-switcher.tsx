"use client";

import { useState, useTransition } from "react";
import { setLanguage, useLocale, useTranslations } from "@/shared/i18n";

// Native select supplies keyboard, screen-reader and touch interaction. The
// overlay shows a short code while the opened options retain their full names.
export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <span className="relative inline-flex h-11 w-16 shrink-0 rounded-default border border-current/40 text-label-md">
      <select
        aria-label={t("Change language")}
        aria-busy={pending}
        value={locale}
        title={failed ? t("Could not change language. Please try again.") : t("Language")}
        disabled={pending}
        className="h-full w-full cursor-pointer appearance-none rounded-default bg-transparent text-transparent disabled:cursor-wait"
        onChange={event => {
          const next = event.target.value;
          setFailed(false);
          startTransition(async () => {
            try { await setLanguage(next); }
            catch { setFailed(true); }
          });
        }}
      >
        <option className="bg-surface-bright text-on-surface" value="en" lang="en">{t("English")}</option>
        <option className="bg-surface-bright text-on-surface" value="ru" lang="ru">{t("Русский")}</option>
        <option className="bg-surface-bright text-on-surface" value="kk" lang="kk">{t("Қазақша")}</option>
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1 font-label font-medium">
        {locale.toUpperCase()}
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="m1 1 4 4 4-4" stroke="currentColor" strokeWidth="1.5" /></svg>
      </span>
      {failed && <span role="alert" className="absolute top-full right-0 z-50 mt-1 w-48 rounded-default border border-error bg-surface-bright p-2 text-body-md text-error">{t("Could not change language. Please try again.")}</span>}
    </span>
  );
}
