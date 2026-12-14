"use client";

import { useTranslations, type MessageKey } from "@/shared/i18n";

import { OiButton } from "@/shared/ui";
import { useState, type FormEvent } from "react";
import { signInErrorMessage, signInWithEmail, signInWithGoogle } from "../api/sign-in";

export default function LoginForm() {
  const t = useTranslations();
  const [loading, setLoading] = useState<"email" | "google" | null>(null);
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState<MessageKey | "">("");

  async function handleSignIn(method: "email" | "google", authenticate: () => Promise<unknown>) {
    setLoading(method);
    setMessage("");
    try {
      await authenticate();
      window.location.replace("/");
    } catch (error) {
      setMessage(method === "google" ? signInErrorMessage(error) : "Sign-in failed. Check your email and password and try again.");
      setLoading(null);
    }
  }

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void handleSignIn("email", () => signInWithEmail(String(fields.get("email")).trim(), String(fields.get("password"))));
  }

  const inputStyle = "w-full rounded-md border border-outline-variant bg-surface-container-low py-2.5 text-body-md text-on-surface placeholder:text-outline focus:border-on-surface max-md:min-h-11";
  return (
    <>
      <OiButton variant="google" className="w-full gap-3 rounded-default! border! bg-surface-container-low! py-3! enabled:hover:bg-surface-container!" onClick={() => handleSignIn("google", signInWithGoogle)} disabled={loading !== null}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
          <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
        </svg>
        {loading === "google" ? t("Signing in…") : t("Continue with Google")}
      </OiButton>
      <div className="flex items-center gap-3 text-label-md text-on-surface-variant">
        <span className="h-px flex-1 bg-outline-variant" />
        <span className="md:hidden">{t("or with email")}</span><span className="hidden md:inline">{t("or sign in with email")}</span>
        <span className="h-px flex-1 bg-outline-variant" />
      </div>
      <form method="post" onSubmit={submitEmail} className="flex flex-col gap-3.5 md:gap-gutter-md">
        <div className="flex flex-col gap-1 md:gap-1.5">
          <label htmlFor="login-email" className="font-label text-label-md md:text-label-lg">{t("Email address")}</label>
          <input id="login-email" className={inputStyle + " px-3.5"} name="email" type="email" autoComplete="username" placeholder={t("example@email.com")} required
            onInvalid={event => event.currentTarget.setCustomValidity(t(event.currentTarget.validity.valueMissing ? "Enter your email address." : "Enter a valid email address."))}
            onInput={event => event.currentTarget.setCustomValidity("")} />
        </div>
        <div className="flex flex-col gap-1 md:gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="font-label text-label-md md:text-label-lg">{t("Password")}</label>
            <span role="link" aria-disabled="true" className="font-label text-label-md text-primary">{t("Forgot password?")}</span>
          </div>
          <div className="relative flex items-center">
            <input id="login-password" className={inputStyle + " pl-3.5 pr-12 md:pr-11"} name="password" type={visible ? "text" : "password"} autoComplete="current-password" placeholder={t("Enter your password")} required
              onInvalid={event => event.currentTarget.setCustomValidity(t("Enter your password"))}
              onInput={event => event.currentTarget.setCustomValidity("")} />
            <button type="button" aria-label={t("Toggle password visibility")} aria-pressed={visible} onClick={() => setVisible(!visible)} className="absolute right-1.5 flex size-10 items-center justify-center rounded-default text-on-surface-variant md:right-2.5 md:size-8">
              <span aria-hidden="true" className="login-symbol">{visible ? "visibility_off" : "visibility"}</span>
            </button>
          </div>
        </div>
        <OiButton type="submit" className="mt-1 w-full py-3! md:mt-0 lg:mt-2" disabled={loading !== null}>
          {loading === "email" ? t("Signing in…") : t("Sign In to Studio")}
          <span aria-hidden="true" className="login-symbol">arrow_forward</span>
        </OiButton>
      </form>
      <p role="status" className={message ? "text-body-md text-error" : "sr-only"}>
        {loading ? t("Signing in…") : message ? t(message) : ""}
      </p>
    </>
  );
}
