"use client";

import { useTranslations, type MessageKey } from "@/shared/i18n";

import { OiButton } from "@/shared/ui";
import { useEffect, useState } from "react";

export default function LogoutButtons() {
  const t = useTranslations();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<MessageKey | "">("");

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === "session-logout") window.location.reload();
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  async function logout(endpoint: "logout" | "logout-all") {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/auth/${endpoint}`, { method: "POST", redirect: "error" });
      if (response.status === 401) {
        window.location.replace("/login");
        return;
      }
      if (!response.ok) throw new Error();
    } catch {
      setMessage("Unable to complete logout. Please try again.");
      setPending(false);
      return;
    }

    try {
      localStorage.setItem("session-logout", String(Date.now()));
    } catch {
      // Navigation still works when the browser blocks local storage.
    }
    window.location.replace("/login");
  }

  return (
    <div className="text-center">
      <div className="flex flex-col gap-2">
        <OiButton variant="secondary" disabled={pending} onClick={() => logout("logout")}>{t("Logout")}</OiButton>
        <OiButton variant="secondary" disabled={pending} onClick={() => logout("logout-all")}>{t("Logout All Devices")}</OiButton>
      </div>
      <p role="status">{pending ? t("Logging out…") : message ? t(message) : ""}</p>
    </div>
  );
}
