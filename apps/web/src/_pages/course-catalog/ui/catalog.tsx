"use client";

import { useTranslations } from "@/shared/i18n";

import { useState } from "react";
import { CourseCard, type CatalogCourse } from "@/widgets/course-catalog";
import { AccentMessage, OiButton, PaperCard, SearchInput } from "@/shared/ui";

const filters = ["All", "Not started", "In progress", "Completed"] as const;
type Filter = typeof filters[number];

export type { CatalogCourse };

export function Catalog({ courses, initialQuery = "" }: { courses: CatalogCourse[]; initialQuery?: string }) {
  const t = useTranslations();
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<Filter>("All");
  const term = query.trim().toLowerCase();
  const visible = courses.filter(course => (filter === "All" || course.status === filter) &&
    [course.title, course.description, ...course.lessonTitles].some(text => text.toLowerCase().includes(term)));
  const hasProgress = courses.some(course => course.status !== "Progress unavailable");

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {courses.length > 0 && <div role="search" className="lg:relative lg:z-30 -mb-0.5 md:-mb-1.5 lg:-mt-[88px] lg:mb-[17px] lg:w-[min(50%,28rem)]">
        <SearchInput label={t("Search courses and lessons")} placeholder={t("Search courses and lessons…")} value={query} onChange={event => setQuery(event.target.value)} />
      </div>}
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-display-lg-mobile md:text-headline-lg lg:text-display-lg lg:leading-none"><AccentMessage message={t("All Courses")} accentClassName="relative inline-block text-primary-container" decoration={<svg aria-hidden="true" viewBox="0 0 180 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 hidden h-3 w-full lg:block"><path d="M2 8C52 3 128 2 178 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" /></svg>} /></h1>
          <p className="mt-3 hidden text-body-lg text-on-surface-variant lg:block">{t("Explore street-smart English studios—from foundational grammar to real-world conversation.")}</p>
        </div>
        <span aria-live="polite" aria-atomic="true" className="shrink-0 text-label-md tabular-nums md:rounded-sm md:border md:border-outline-variant md:bg-surface-bright md:px-2.5 md:py-1 lg:text-label-lg">{t("Courses: {count}", { count: visible.length })}</span>
      </header>
      {hasProgress && <div role="group" aria-label={t("Filter courses by progress")} className="flex gap-2 overflow-x-auto p-1 -m-1 md:-mt-2 lg:-mt-3">
        {filters.map(item => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}
          className="min-h-9 shrink-0 rounded-sm md:min-h-8 lg:min-h-[38px] border border-outline-variant bg-surface-bright px-3.5 text-label-md hover:bg-surface-container aria-pressed:border-inverse-surface aria-pressed:bg-inverse-surface aria-pressed:text-inverse-on-surface lg:px-4 lg:text-label-lg">
          <AccentMessage message={t(item)} accentClassName="hidden lg:inline" />
        </button>)}
      </div>}
      {visible.length ? <section aria-label={t("Course list")} className="grid items-stretch gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 lg:gap-6">
        {visible.map(course => <CourseCard key={course.href} course={course} />)}
      </section> : <PaperCard>
        <p role="status">{courses.length ? t("No courses match your search or filter.") : t("No courses are published yet.")}</p>
        {courses.length > 0 && <OiButton className="mt-4" variant="secondary" onClick={() => { setQuery(""); setFilter("All"); }}>{t("Clear search and filters")}</OiButton>}
      </PaperCard>}
    </div>
  );
}
