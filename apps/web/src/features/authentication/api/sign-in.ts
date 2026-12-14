import type { MessageKey } from "@/shared/i18n";
import { browserPopupRedirectResolver, GoogleAuthProvider, initializeAuth, inMemoryPersistence, signOut, signInWithEmailAndPassword, signInWithPopup, type Auth, type User } from "firebase/auth";
import { getFirebaseClientApp } from "./firebase-client";

function getClientAuth() {
  return initializeAuth(getFirebaseClientApp(), {
    persistence: inMemoryPersistence,
  });
}

export async function signInWithEmail(email: string, password: string) {
  const auth = getClientAuth();
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return createSession(auth, user);
}

export async function signInWithGoogle() {
  const auth = getClientAuth();
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver);
  return createSession(auth, user);
}

async function createSession(auth: Auth, user: User) {
  try {
    const idToken = await user.getIdToken();
    const response = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      redirect: "error",
    });
    if (!response.ok) throw new Error("Session request rejected");
    await signOut(auth);
  } catch {
    throw new Error("Unable to complete the server session exchange.");
  }
  return { name: user.displayName, email: user.email, uid: user.uid };
}

export function signInErrorMessage(error: unknown): MessageKey {
  if (error && typeof error === "object" && "code" in error) {
    switch (error.code) {
      case "auth/popup-closed-by-user":
      case "auth/cancelled-popup-request":
      case "auth/user-cancelled":
        return "Sign-in cancelled. You can try again.";
      case "auth/popup-blocked":
        return "Allow popups for this site and try again.";
    }
  }
  return "Google sign-in failed. Please try again.";
}
