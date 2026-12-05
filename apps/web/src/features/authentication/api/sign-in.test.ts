import { afterEach, describe, expect, it, vi } from "vitest";
import { browserPopupRedirectResolver, GoogleAuthProvider, initializeAuth, inMemoryPersistence, signOut, signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { signInErrorMessage, signInWithEmail, signInWithGoogle } from "./sign-in";

vi.mock("./firebase-client", () => ({ getFirebaseClientApp: () => ({ name: "test" }) }));
vi.mock("firebase/auth", () => ({
  browserPopupRedirectResolver: {},
  GoogleAuthProvider: class {},
  initializeAuth: vi.fn(() => ({ name: "auth" })),
  inMemoryPersistence: {},
  signInWithPopup: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
}));

describe("Google sign-in", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses memory persistence and returns only display fields", async () => {
    const post = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", post);
    const user = { getIdToken: async () => "test-token", displayName: "Alex", email: "alex@example.com", uid: "123", extra: "ignored" };
    vi.mocked(signInWithPopup).mockResolvedValueOnce({ user } as unknown as Awaited<ReturnType<typeof signInWithPopup>>);
    await expect(signInWithGoogle()).resolves.toEqual({ name: "Alex", email: user.email, uid: "123" });
    expect(post).toHaveBeenCalledWith("/api/auth/session", expect.objectContaining({
      method: "POST", body: JSON.stringify({ idToken: "test-token" }),
    }));
    expect(signOut).toHaveBeenCalledWith({ name: "auth" });
    expect(initializeAuth).toHaveBeenCalledWith({ name: "test" }, { persistence: inMemoryPersistence });
    expect(signInWithPopup).toHaveBeenCalledWith({ name: "auth" }, expect.any(GoogleAuthProvider), browserPopupRedirectResolver);
  });

  it.each(["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"])("handles cancellation %s", (code) => {
    expect(signInErrorMessage({ code })).toMatch(/cancelled/i);
  });

  it("explains how to retry a blocked popup", () => {
    expect(signInErrorMessage({ code: "auth/popup-blocked" })).toMatch(/allow popups/i);
  });

  it("keeps unexpected error details out of the UI", () => {
    expect(signInErrorMessage(new Error("internal details"))).toBe("Google sign-in failed. Please try again.");
  });
});

it("exchanges the email sign-in token for a server session", async () => {
  const post = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", post);
  try {
    const user = { getIdToken: async () => "email-token", email: "alex@example.com", uid: "123" };
    vi.mocked(signInWithEmailAndPassword).mockResolvedValueOnce({ user } as unknown as Awaited<ReturnType<typeof signInWithEmailAndPassword>>);
    await signInWithEmail(user.email, "test-password");
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith({ name: "auth" }, user.email, "test-password");
    expect(post).toHaveBeenCalledWith("/api/auth/session", expect.objectContaining({
      body: JSON.stringify({ idToken: "email-token" }),
    }));
  } finally {
    vi.unstubAllGlobals();
  }
});
