import "server-only";

import { getAuth } from "firebase-admin/auth";
import { checkTrustedOrigin, sessionCookieResponse, sessionLifetimeSeconds } from "@/server/auth/session-http";
import { getFirebaseAdminApp } from "@/server/firebase/admin";

export async function POST(request: Request) {
  const rejection = checkTrustedOrigin(request);
  if (rejection) return rejection;
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return new Response(null, { status: 415 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("idToken" in body) ||
      typeof body.idToken !== "string" || !body.idToken.trim()) {
    return new Response(null, { status: 400 });
  }

  try {
    const auth = getAuth(getFirebaseAdminApp());
    const { auth_time } = await auth.verifyIdToken(body.idToken, true);
    const ageSeconds = Math.floor(Date.now() / 1000) - auth_time;
    if (!Number.isSafeInteger(auth_time) || ageSeconds < 0 || ageSeconds > 300) {
      return new Response(null, { status: 401 });
    }

    const cookie = await auth.createSessionCookie(body.idToken, { expiresIn: sessionLifetimeSeconds * 1000 });
    return sessionCookieResponse(cookie, sessionLifetimeSeconds);
  } catch (error) {
    const invalidTokenCodes = ["auth/argument-error", "auth/invalid-id-token", "auth/id-token-expired",
      "auth/id-token-revoked", "auth/user-disabled", "auth/user-not-found"];
    const rejected = error && typeof error === "object" && "code" in error &&
      typeof error.code === "string" && invalidTokenCodes.includes(error.code);
    return new Response(null, { status: rejected ? 401 : 503 });
  }
}
