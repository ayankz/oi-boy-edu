import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as logout } from "@/app/api/auth/logout/route";
import { POST as logoutAll } from "@/app/api/auth/logout-all/route";

const { cookie, verify, revoke } = vi.hoisted(() => ({
  cookie: vi.fn(), verify: vi.fn(), revoke: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: cookie }) }));
vi.mock("@/server/auth/session", () => import("@/server/auth/session"));
vi.mock("@/server/firebase/admin", () => ({ getFirebaseAdminApp: vi.fn() }));
vi.mock("@/server/firebase/admin", () => ({ getFirebaseAdminApp: vi.fn() }));
vi.mock("firebase-admin/auth", () => ({
  getAuth: () => ({ verifySessionCookie: verify, revokeRefreshTokens: revoke }),
}));

const origin = "https://app.example";
function request(source: string | null = origin) {
  return new Request(origin, { method: "POST", headers: source ? { origin: source } : {} });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("AUTH_TRUSTED_ORIGIN", origin);
  vi.stubEnv("NODE_ENV", "production");
  cookie.mockReturnValue({ value: "fixture" });
  verify.mockResolvedValue({ uid: "verified-user" });
});
afterEach(() => vi.unstubAllEnvs());

describe.each([["logout", logout], ["logout-all", logoutAll]] as const)("%s", (_, post) => {
  it.each([null, "null", "https://other.example"])("rejects origin %s before side effects", async source => {
    const response = await post(request(source));
    expect(response.status).toBe(403);
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(cookie).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
  });

  it("fails closed when the trusted origin is missing", async () => {
    vi.stubEnv("AUTH_TRUSTED_ORIGIN", "");
    expect((await post(request())).status).toBe(503);
    expect(revoke).not.toHaveBeenCalled();
  });

  it("expires the host-only session cookie with matching production attributes", async () => {
    const response = await post(request());
    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const attributes = response.headers.get("set-cookie")?.toLowerCase().split("; ");
    expect(attributes).toEqual(expect.arrayContaining(["session=", "max-age=0", "path=/", "secure", "httponly", "samesite=lax"]));
    expect(response.headers.get("set-cookie")).not.toMatch(/domain=/i);
  });
});

it("clears local cookies even without a valid session, without revoking other sessions", async () => {
  cookie.mockReturnValue(undefined);
  expect((await logout(request())).status).toBe(204);
  expect(verify).not.toHaveBeenCalled();
  expect(revoke).not.toHaveBeenCalled();
});

it("revokes only the user identified by the verified session", async () => {
  expect((await logoutAll(request())).status).toBe(204);
  expect(verify).toHaveBeenCalledWith("fixture", true);
  expect(revoke).toHaveBeenCalledExactlyOnceWith("verified-user");
});

it("rejects a revoked session before attempting all-device logout", async () => {
  verify.mockRejectedValue({ code: "auth/session-cookie-revoked" });
  const response = await logoutAll(request());
  expect(response.status).toBe(401);
  expect(response.headers.has("set-cookie")).toBe(false);
  expect(revoke).not.toHaveBeenCalled();
});

it("preserves the current cookie for retry if revocation fails", async () => {
  revoke.mockRejectedValue(new Error("private detail"));
  const response = await logoutAll(request());
  expect(response.status).toBe(503);
  expect(await response.text()).toBe("");
  expect(response.headers.has("set-cookie")).toBe(false);
});
