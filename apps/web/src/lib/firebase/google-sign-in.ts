import { browserPopupRedirectResolver, GoogleAuthProvider, initializeAuth, inMemoryPersistence, signOut, signInWithPopup } from "firebase/auth";
import { getFirebaseClientApp } from "./client";

export async function signInWithGoogle() {
  const auth = initializeAuth(getFirebaseClientApp(), {
    persistence: inMemoryPersistence,
  });
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver);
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

export function signInErrorMessage(error: unknown) {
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
