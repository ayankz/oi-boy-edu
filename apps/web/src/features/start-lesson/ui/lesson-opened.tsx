"use client";

import { useTranslations } from "@/shared/i18n";

import { useEffect, useRef, useState } from "react";

export function LessonOpened({ startAction }: { startAction: () => Promise<void> }) {
  const t = useTranslations();
  const requested = useRef(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    startAction().catch(() => setFailed(true));
  }, [startAction]);
  return failed ? <p role="alert">{t("Could not save your lesson visit. Refresh to retry.")}</p> : null;
}
