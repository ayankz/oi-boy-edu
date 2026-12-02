"use client";

import { useState } from "react";
import { signInErrorMessage, signInWithGoogle } from "@/lib/firebase/google-sign-in";

export default function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSignIn() {
    setLoading(true);
    setMessage("");
    try {
      await signInWithGoogle();
      window.location.replace("/");
    } catch (error) {
      setMessage(signInErrorMessage(error));
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-20">
      <h1 className="mb-6 text-3xl font-semibold">Sign in</h1>
      <button type="button" onClick={handleSignIn} disabled={loading}
        className="rounded-md border px-4 py-2 font-medium disabled:opacity-60">
        {loading ? "Signing in…" : "Continue with Google"}
      </button>
      <p role="status" className="mt-3">{message}</p>
    </main>
  );
}
