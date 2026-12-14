import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { createTranslator, localeCookie, resolveLocale } from "./core";

export const getLocale = cache(async () => resolveLocale((await cookies()).get(localeCookie)?.value));
export const getTranslations = cache(async () => {
  return createTranslator(await getLocale());
});
