import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/auth/session/route";

vi.mock("server-only", () => ({}));

const auth = vi.hoisted(() => ({ verifyIdToken: vi.fn(), createSessionCookie: vi.fn() }));
vi.mock("firebase-admin/auth", () => ({ getAuth: () => auth }));
vi.mock("@/server/firebase/admin", () => ({ getFirebaseAdminApp: () => ({}) }));

const origin = "https://app.example";
function post(body = '{"idToken":"fixture"}', source: string | null = origin, type = "application/json") {
  const headers = new Headers({ "content-type": type });
  if (source !== null) headers.set("origin", source);
  return POST(new Request(origin + "/api/auth/session", { method: "POST", headers, body }));
}

describe("session cookie exchange", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("AUTH_TRUSTED_ORIGIN", origin);
    vi.useFakeTimers();
    vi.setSystemTime(1_800_000_000_000);
    auth.verifyIdToken.mockResolvedValue({ auth_time: 1_800_000_000 - 300 });
    auth.createSessionCookie.mockResolvedValue("fixture-cookie");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("checks revocation and issues a five-day production cookie at the freshness boundary", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await post();
    expect(response.status).toBe(204);
    expect(auth.verifyIdToken).toHaveBeenCalledWith("fixture", true);
    expect(auth.createSessionCookie).toHaveBeenCalledWith("fixture", { expiresIn: 432000000 });
    const attributes = response.headers.get("set-cookie")?.toLowerCase().split("; ");
    expect(attributes).toEqual(expect.arrayContaining([
      "session=fixture-cookie", "max-age=432000", "httponly", "secure", "path=/", "samesite=lax",
    ]));
  });
  it.each([null, "null", "https://elsewhere.example"])("rejects origin %s before verification", async source => {
    expect((await post(undefined, source)).status).toBe(403);
    expect(auth.verifyIdToken).not.toHaveBeenCalled();
  });
  it.each(["{", "null", "{}", '{"idToken":1}', '{"idToken":" "}'])("rejects invalid JSON bodies (%s)", async body => {
    expect((await post(body)).status).toBe(400);
    expect(auth.verifyIdToken).not.toHaveBeenCalled();
  });
  it("rejects non-JSON submissions", async () => {
    expect((await post(undefined, origin, "text/plain")).status).toBe(415);
  });
  it.each([1_799_999_699, 1_800_000_001, undefined])("rejects invalid auth_time %s", async auth_time => {
    auth.verifyIdToken.mockResolvedValue({ auth_time });
    expect((await post()).status).toBe(401);
    expect(auth.createSessionCookie).not.toHaveBeenCalled();
  });
  it.each(["auth/id-token-revoked", "auth/id-token-expired", "auth/invalid-id-token"])("rejects %s", async code => {
    auth.verifyIdToken.mockRejectedValue({ code });
    const response = await post();
    expect(response.status).toBe(401);
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(auth.createSessionCookie).not.toHaveBeenCalled();
  });
  it("returns a service error if cookie issuance fails", async () => {
    auth.createSessionCookie.mockRejectedValue(new Error("unavailable"));
    const response = await post();
    expect(response.status).toBe(503);
    expect(response.headers.has("set-cookie")).toBe(false);
  });
});
