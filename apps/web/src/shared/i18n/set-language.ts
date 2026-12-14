"use server";

import { cookies } from "next/headers";
import { localeCookie, resolveLocale } from "./core";

export async function setLanguage(value: string) {
  (await cookies()).set(localeCookie, resolveLocale(value), {
    path: "/", maxAge: 31536000, sameSite: "lax", httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
