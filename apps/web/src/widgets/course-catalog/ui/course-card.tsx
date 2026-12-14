"use client";

import { formatPercent, useLocale, useTranslations } from "@/shared/i18n";
import Link from "next/link";
import { AccentMessage } from "@/shared/ui";

export type CatalogCourse = {
  href: string;
  actionHref: string;
  title: string;
  description: string;
  lessonTitles: string[];
  total: number;
  completed: number;
  status: "Not started" | "In progress" | "Completed" | "Progress unavailable";
};

export function CourseCard({ course, headingLevel = 2 }: { course: CatalogCourse; headingLevel?: 2 | 3 }) {
  const t = useTranslations();
  const locale = useLocale();
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const { title, href, actionHref, status, total, completed } = course;
  const ongoing = status === "In progress";
  const showProgress = ongoing || status === "Completed";
  const percent = total ? Math.round(completed / total * 100) : 0;
  const action = ongoing ? t("Continue Course") : status === "Not started" && total ? t("Start Course") : t("View Course");

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-bright">
      <div className="h-32 shrink-0 border-b border-outline-variant bg-paper-warm bg-[url('/catalog-books.jpg')] bg-cover bg-center p-2.5 md:h-36 lg:h-44 lg:p-3">
        <span className="inline-block rounded-sm border border-outline-variant bg-surface-bright px-2 py-0.5 text-label-md lg:px-2.5 lg:py-1">{t(status)}</span>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5 md:gap-3 md:p-4">
        <div className="space-y-1.5">
          <Heading className="font-title text-title-md wrap-anywhere lg:text-title-lg"><Link href={href} className="hover:underline">{title}</Link></Heading>
          {course.description && <p className="line-clamp-3 text-body-md wrap-anywhere text-on-surface-variant">{course.description}</p>}
        </div>
        <div className="flex flex-col gap-2 lg:gap-3 lg:border-t lg:border-outline-variant lg:pt-2">
          <div className="flex items-center justify-between gap-2 text-label-md tabular-nums text-on-surface-variant md:flex-wrap">
            <span className={showProgress ? "max-md:sr-only" : ""}>{t("Lessons: {count}", { count: total })}</span>
            {showProgress && <>
              <span className="text-primary max-md:order-last"><AccentMessage message={t("{percent} complete", { percent: formatPercent(locale, percent / 100) })} accentClassName="hidden lg:inline" /></span>
              <progress aria-label={t("Lesson completion: {title}", { title })} value={completed} max={total} className="h-2 min-w-0 flex-1 appearance-none overflow-hidden rounded-full bg-surface-dim md:basis-full [&::-moz-progress-bar]:bg-brand-orange [&::-webkit-progress-bar]:bg-surface-dim [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-brand-orange" />
            </>}
          </div>
          <Link href={actionHref} aria-label={t("{action}: {title}", { action, title })}
            className={`oi-button flex min-h-11 items-center justify-center gap-2 rounded-default px-4 text-label-md lg:text-label-lg ${ongoing ? "bg-primary-container text-on-primary-container hover:bg-primary" : "border border-on-surface bg-surface-container-low hover:bg-inverse-surface hover:text-inverse-on-surface"}`}>
            {ongoing && <span aria-hidden="true" className="hidden lg:inline">▶</span>}{action}
            {!ongoing && <span aria-hidden="true" className="hidden lg:inline">→</span>}
          </Link>
        </div>
      </div>
    </article>
  );
}

