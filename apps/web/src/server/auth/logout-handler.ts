import "server-only";

import { checkTrustedOrigin, sessionCookieResponse } from "@/server/auth/session-http";

export async function POST(request: Request) {
  return checkTrustedOrigin(request) ?? sessionCookieResponse("", 0);
}
