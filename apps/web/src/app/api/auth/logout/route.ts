import { checkTrustedOrigin, sessionCookieResponse } from "../session-http";

export async function POST(request: Request) {
  return checkTrustedOrigin(request) ?? sessionCookieResponse("", 0);
}
