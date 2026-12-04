"use client";

import Link from "next/link";
import { useState } from "react";
import { OiButton, PaperCard, SearchInput } from "../../../components/ui";

const filters = ["All", "Not started", "In progress", "Completed"] as const;
type Filter = typeof filters[number];

export type CatalogCourse = {
  href: string;
  actionHref: string;
  title: string;
  description: string;
  lessonTitles: string[];
  total: number;
  completed: number;
  status: Exclude<Filter, "All"> | "Progress unavailable";
};

function CourseCard({ course }: { course: CatalogCourse }) {
  const { title, href, actionHref, status, total, completed } = course;
  const ongoing = status === "In progress";
  const showProgress = ongoing || status === "Completed";
  const percent = total ? Math.round(completed / total * 100) : 0;
  const action = ongoing ? "Continue Course" : status === "Not started" && total ? "Start Course" : "View Course";

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-bright">
      <div className="h-32 shrink-0 border-b border-outline-variant bg-paper-warm bg-[url('/catalog-books.jpg')] bg-cover bg-center p-2.5 md:h-36 lg:h-44 lg:p-3">
        <span className="inline-block rounded-sm border border-outline-variant bg-surface-bright px-2 py-0.5 text-label-md lg:px-2.5 lg:py-1">{status}</span>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5 md:gap-3 md:p-4">
        <div className="space-y-1.5">
          <h2 className="font-title text-title-md wrap-anywhere lg:text-title-lg"><Link href={href} className="hover:underline">{title}</Link></h2>
          {course.description && <p className="line-clamp-3 text-body-md wrap-anywhere text-on-surface-variant">{course.description}</p>}
        </div>
        <div className="flex flex-col gap-2 lg:gap-3 lg:border-t lg:border-outline-variant lg:pt-2">
          <div className="flex items-center justify-between gap-2 text-label-md tabular-nums text-on-surface-variant md:flex-wrap">
            <span className={showProgress ? "max-md:sr-only" : ""}>{total} {total === 1 ? "Lesson" : "Lessons"}</span>
            {showProgress && <>
              <span className="text-primary max-md:order-last">{percent}%<span className="hidden lg:inline"> Complete</span></span>
              <progress aria-label={`${title} lesson completion`} value={completed} max={total} className="h-2 min-w-0 flex-1 appearance-none overflow-hidden rounded-full bg-surface-dim md:basis-full [&::-moz-progress-bar]:bg-brand-orange [&::-webkit-progress-bar]:bg-surface-dim [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-brand-orange" />
            </>}
          </div>
          <Link href={actionHref} aria-label={`${action}: ${title}`}
            className={`oi-button flex min-h-11 items-center justify-center gap-2 rounded-default px-4 text-label-md lg:text-label-lg ${ongoing ? "bg-primary-container text-on-primary-container hover:bg-primary" : "border border-on-surface bg-surface-container-low hover:bg-inverse-surface hover:text-inverse-on-surface"}`}>
            {ongoing && <span aria-hidden="true" className="hidden lg:inline">▶</span>}{action}
            {!ongoing && <span aria-hidden="true" className="hidden lg:inline">→</span>}
          </Link>
        </div>
      </div>
    </article>
  );
}

export function Catalog({ courses, initialQuery = "" }: { courses: CatalogCourse[]; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<Filter>("All");
  const term = query.trim().toLowerCase();
  const visible = courses.filter(course => (filter === "All" || course.status === filter) &&
    [course.title, course.description, ...course.lessonTitles].some(text => text.toLowerCase().includes(term)));
  const hasProgress = courses.some(course => course.status !== "Progress unavailable");

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {courses.length > 0 && <div role="search" className="lg:relative lg:z-30 -mb-0.5 md:-mb-1.5 lg:-mt-[88px] lg:mb-[17px] lg:w-[min(50%,28rem)]">
        <SearchInput label="Search courses and lessons" placeholder="Search courses and lessons…" value={query} onChange={event => setQuery(event.target.value)} />
      </div>}
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-headline text-display-lg-mobile md:text-headline-lg lg:text-display-lg lg:leading-none">All <span className="relative inline-block text-primary-container">Courses
            <svg aria-hidden="true" viewBox="0 0 180 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 hidden h-3 w-full lg:block"><path d="M2 8C52 3 128 2 178 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" /></svg>
          </span></h1>
          <p className="mt-3 hidden text-body-lg text-on-surface-variant lg:block">Explore street-smart English studios—from foundational grammar to real-world conversation.</p>
        </div>
        <span aria-live="polite" aria-atomic="true" className="shrink-0 text-label-md tabular-nums md:rounded-sm md:border md:border-outline-variant md:bg-surface-bright md:px-2.5 md:py-1 lg:text-label-lg">{visible.length} {visible.length === 1 ? "Course" : "Courses"}</span>
      </header>
      {hasProgress && <div role="group" aria-label="Filter courses by progress" className="flex gap-2 overflow-x-auto p-1 -m-1 md:-mt-2 lg:-mt-3">
        {filters.map(item => <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}
          className="min-h-9 shrink-0 rounded-sm md:min-h-8 lg:min-h-[38px] border border-outline-variant bg-surface-bright px-3.5 text-label-md hover:bg-surface-container aria-pressed:border-inverse-surface aria-pressed:bg-inverse-surface aria-pressed:text-inverse-on-surface lg:px-4 lg:text-label-lg">
          {item}{item === "All" && <span className="hidden lg:inline"> Courses</span>}
        </button>)}
      </div>}
      {visible.length ? <section aria-label="Course list" className="grid items-stretch gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 lg:gap-6">
        {visible.map(course => <CourseCard key={course.href} course={course} />)}
      </section> : <PaperCard>
        <p role="status">{courses.length ? "No courses match your search or filter." : "No courses are published yet."}</p>
        {courses.length > 0 && <OiButton className="mt-4" variant="secondary" onClick={() => { setQuery(""); setFilter("All"); }}>Clear search and filters</OiButton>}
      </PaperCard>}
    </div>
  );
}
