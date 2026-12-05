import { getAuth } from "firebase-admin/auth";
import { getFirebaseAdminApp } from "@/server/firebase/admin";
import { withApiSession } from "@/server/auth/session";
import { checkTrustedOrigin, sessionCookieResponse } from "@/server/auth/session-http";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rejection = checkTrustedOrigin(request);
  if (rejection) return rejection;

  return withApiSession(async ({ uid }) => {
    try {
      await getAuth(getFirebaseAdminApp()).revokeRefreshTokens(uid);
    } catch {
      return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    return sessionCookieResponse("", 0);
  });
}
