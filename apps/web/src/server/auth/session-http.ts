import "server-only";

import { NextResponse } from "next/server";

export const sessionLifetimeSeconds = 5 * 24 * 60 * 60;

export function checkTrustedOrigin(request: Request) {
  const origin = process.env.AUTH_TRUSTED_ORIGIN;
  if (!origin) return new Response(null, { status: 503 });
  if (origin === "null" || request.headers.get("origin") !== origin) {
    return new Response(null, { status: 403 });
  }
  return null;
}

export function sessionCookieResponse(cookie: string, maxAge: number) {
  const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  response.cookies.set("session", cookie, {
    maxAge,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
