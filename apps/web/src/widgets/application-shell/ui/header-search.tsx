"use client";

import { usePathname } from "next/navigation";
import { SearchInput } from "@/shared/ui";

export function HeaderSearch() {
  const pathname = usePathname();
  if (!/^\/courses\/[^/]+\/?$/.test(pathname)) return null;
  return <form role="search" action="/courses" className="hidden w-full max-w-md lg:block">
    <SearchInput label="Search courses and lessons" name="q" placeholder="Search courses and lessons…" />
  </form>;
}
