import "server-only";

import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getFirebaseAdminApp } from "@/server/firebase/admin";

const invalidSessionCodes = new Set([
  "auth/argument-error",
  "auth/session-cookie-expired",
  "auth/session-cookie-revoked",
  "auth/user-disabled",
  "auth/user-not-found",
]);

export async function getSession() {
  const cookie = (await cookies()).get("session")?.value;
  if (!cookie) return null;

  try {
    return await getAuth(getFirebaseAdminApp()).verifySessionCookie(cookie, true);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error &&
        typeof error.code === "string" && invalidSessionCodes.has(error.code)) {
      return null;
    }
    throw new Error("Session verification unavailable");
  }
}

export async function requirePageSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function withApiSession(handler: (session: DecodedIdToken) => Promise<Response> | Response) {
  let session;
  try {
    session = await getSession();
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!session) {
    return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  return handler(session);
}
