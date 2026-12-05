"use client";

import { useEffect, useRef, useState } from "react";

export function LessonOpened({ startAction }: { startAction: () => Promise<void> }) {
  const requested = useRef(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    startAction().catch(() => setFailed(true));
  }, [startAction]);
  return failed ? <p role="alert">Could not save your lesson visit. Refresh to retry.</p> : null;
}
