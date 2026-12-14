import { expect, it, vi } from "vitest";
import LoginPage from "@/app/login/page";

vi.mock("next/headers", () => ({ cookies: async () => new Map() }));
vi.mock("server-only", () => ({}));

const session = vi.hoisted(() => vi.fn());
vi.mock("@/server/auth/session", () => ({ getSession: session }));
vi.mock("@/features/authentication/ui/login-form", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => { throw new Error("Redirect to " + path); },
}));

it("redirects a verified login visitor home", async () => {
  session.mockResolvedValue({ uid: "user" });
  await expect(LoginPage()).rejects.toThrow("Redirect to /");
});

it("renders the login form for guests", async () => {
  session.mockResolvedValue(null);
  expect(await LoginPage()).toBeDefined();
});
