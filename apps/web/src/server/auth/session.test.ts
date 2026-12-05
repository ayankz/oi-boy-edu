import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSession, requirePageSession, withApiSession } from "@/server/auth/session";

const { readCookie, verify, redirect } = vi.hoisted(() => ({
  readCookie: vi.fn(),
  verify: vi.fn(),
  redirect: vi.fn((path: string) => { throw new Error("Redirect to " + path); }),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/firebase/admin", () => ({ getFirebaseAdminApp: vi.fn() }));
vi.mock("firebase-admin/auth", () => ({ getAuth: () => ({ verifySessionCookie: verify }) }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: readCookie }) }));
vi.mock("next/navigation", () => ({ redirect }));

beforeEach(() => {
  vi.clearAllMocks();
  readCookie.mockReturnValue({ value: "fixture" });
  verify.mockResolvedValue({ uid: "user" });
});

describe("request session guards", () => {
  it("verifies the session cookie with revocation checks before serving a page or API", async () => {
    expect(await requirePageSession()).toEqual({ uid: "user" });
    const handler = vi.fn(() => new Response(null, { status: 204 }));
    expect((await withApiSession(handler)).status).toBe(204);
    expect(handler).toHaveBeenCalledWith({ uid: "user" });
    expect(readCookie).toHaveBeenCalledWith("session");
    expect(verify).toHaveBeenCalledWith("fixture", true);
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each(["missing", "auth/argument-error", "auth/session-cookie-expired", "auth/session-cookie-revoked"])(
    "redirects pages and denies API access for %s", async reason => {
      if (reason === "missing") readCookie.mockReturnValue(undefined);
      else verify.mockRejectedValue({ code: reason });
      await expect(requirePageSession()).rejects.toThrow("Redirect to /login");
      const handler = vi.fn();
      expect((await withApiSession(handler)).status).toBe(401);
      expect(handler).not.toHaveBeenCalled();
      if (reason === "missing") expect(verify).not.toHaveBeenCalled();
    },
  );

  it("fails closed during a verifier outage without redirecting", async () => {
    verify.mockRejectedValue(new Error("unavailable"));
    await expect(getSession()).rejects.toThrow("Session verification unavailable");
    const handler = vi.fn();
    expect((await withApiSession(handler)).status).toBe(503);
    expect(handler).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });
});
