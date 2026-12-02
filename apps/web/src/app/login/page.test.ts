import { expect, it, vi } from "vitest";
import LoginPage from "./page";

const session = vi.hoisted(() => vi.fn());
vi.mock("@/lib/firebase/session", () => ({ getSession: session }));
vi.mock("./login-form", () => ({ default: () => null }));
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
