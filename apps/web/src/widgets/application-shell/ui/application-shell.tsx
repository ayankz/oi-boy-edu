"use client";

import { useTranslations } from "@/shared/i18n";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoutButtons } from "@/features/authentication";
import { Disclosure } from "@/shared/ui";
import { HeaderSearch } from "./header-search";
import { Icon, LanguageSwitcher, PaperCard } from "@/shared/ui";

const destinations = [
  { label: "Dashboard", href: "/", icon: "home" },
  { label: "Courses", href: "/courses", icon: "menu_book" },
] as const;
type Section = typeof destinations[number]["label"];

function Crown() {
  return (
    <svg aria-hidden="true" width="34" height="22" viewBox="0 0 34 22" fill="none" className="w-[22px] text-brand-orange md:w-[26px] lg:ml-6 lg:w-[34px]">
      <path d="M3 18L6 5L14 12L18 3L23 12L30 6L28 19H3Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Brand() {
  const t = useTranslations();
  return (
    <Link href="/" aria-label={t("Oi-Boy Academy home")} className="inline-flex min-h-11 items-center gap-2 font-logo font-normal text-headline-sm lg:flex-col lg:items-start lg:gap-0 lg:text-headline-md">
      <Crown /><span>Oi-Boy<span className="hidden md:inline lg:block"> Academy</span></span>
    </Link>
  );
}

function Navigation({ section }: { section: Section }) {
  const t = useTranslations();
  return (
    <nav aria-label={t("Main navigation")} className="flex flex-col gap-2 md:flex-row lg:flex-col">
      {destinations.map(({ label, href, icon }) => (
        <Link key={href} href={href} aria-current={section === label ? "location" : undefined}
          className={`oi-nav-link flex min-h-11 items-center gap-3 rounded-default px-4 py-3 text-label-lg ${section === label ? "bg-primary-container text-on-primary-container" : "hover:bg-charcoal-soft"}`}>
          <Icon name={icon} />{t(label)}
        </Link>
      ))}
    </nav>
  );
}

export function ApplicationShell({ section, userLabel, children }: { section: Section; userLabel: string; children: ReactNode }) {
  const t = useTranslations();
  const initials = userLabel.split(/\s+/).slice(0, 2).map(word => word.charAt(0)).join("").toUpperCase();
  return (
    <div className="paper-speckle min-h-screen lg:pl-rail">
      <a href="#main-content" className="sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:not-sr-only focus:bg-surface-bright focus:p-3">{t("Skip to content")}</a>
      <aside className="on-charcoal charcoal-speckle fixed inset-y-0 left-0 hidden w-rail flex-col justify-between overflow-y-auto border-r border-charcoal-soft bg-inverse-surface text-inverse-on-surface lg:flex">
        <div className="flex flex-col gap-gutter-xl p-gutter-lg"><Brand /><Navigation section={section} /></div>
        <div aria-hidden="true" className="pt-gutter-lg">
          <div className="px-gutter-lg pb-3 font-headline text-headline-sm">{t("LEARN")}<br />{t("GROW")}<br />{t("CREATE")}</div>
          <Image src="/academy-skyline.jpg" width={512} height={382} alt="" className="h-36 w-full object-cover opacity-80" />
        </div>
      </aside>
      <header className="oi-header max-lg:charcoal-speckle sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-charcoal-soft bg-inverse-surface px-gutter-md py-3 text-inverse-on-surface md:px-gutter-lg lg:static lg:mx-auto lg:max-w-workspace lg:justify-between lg:border-0 lg:bg-transparent lg:px-gutter-xl lg:text-on-surface">
        <div className="flex items-center gap-3 lg:hidden">
          <Disclosure label={t("Main navigation")} className="md:hidden"
            trigger={<Icon name="menu" />} triggerClass="grid size-11 place-items-center rounded-default bg-charcoal-soft text-title-lg"
            panelClass="on-charcoal absolute inset-x-0 top-full border-b border-charcoal-soft bg-inverse-surface p-gutter-md">
            <Navigation section={section} />
          </Disclosure>
          <Brand />
        </div>
        <div className="hidden md:block lg:hidden"><Navigation section={section} /></div>
        {section === "Courses" && <HeaderSearch />}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          <Disclosure label={t("Account menu for {name}", { name: userLabel })} className="relative min-w-0 shrink-0"
            trigger={<><span className="grid size-9 shrink-0 place-items-center rounded-full border border-brand-orange bg-charcoal-soft text-label-md text-inverse-on-surface">{initials}</span>
              <span className="hidden max-w-32 truncate text-label-lg lg:block">{userLabel}</span><span className="hidden md:inline-flex"><Icon name="expand_more" /></span></>}
            triggerClass="inline-flex min-h-11 min-w-11 max-w-full items-center justify-center gap-2 rounded-md px-1"
            panelClass="absolute top-full right-0 z-40 mt-1 w-max max-w-[calc(100vw-32px)]">
            <PaperCard><p className="mb-3 max-w-60 break-words text-title-md">{userLabel}</p><LogoutButtons /></PaperCard>
          </Disclosure>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto grid w-full max-w-workspace grid-cols-1 gap-gutter-md px-gutter-md py-gutter-md md:grid-cols-2 md:gap-gutter-lg md:p-gutter-lg lg:grid-cols-12 lg:p-gutter-xl">
        <div className="col-span-full min-w-0 space-y-4">{children}</div>
      </main>
    </div>
  );
}
