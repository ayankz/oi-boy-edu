import { createTranslator, formatNumber, formatPercent, type Locale, type Translator } from "@/shared/i18n";
import Link from "next/link";
import type { Course } from "@/entities/learning-content";
import { PaperCard } from "@/shared/ui";
import { WordPressTitle } from "@/shared/ui/index.server";

type StartedCourse = {
  course: Course; total: number; completed: number; inProgress: number; notStarted: number;
  percent: number | null; lessonHref: string | null;
};
type CourseProps = { courses: StartedCourse[]; available: boolean; t?: Translator; locale?: Locale };

export function MyCourses({ courses, available, t = createTranslator("en") }: CourseProps) {
  return <PaperCard className="min-w-0 !p-4 md:!p-6">
    <section aria-labelledby="my-courses-heading">
      <h2 id="my-courses-heading" className="font-headline text-headline-sm md:text-headline-md">{t("My Courses")}</h2>
      {!available ? <p className="mt-4 text-body-md">{t("Your courses are unavailable. Refresh to retry.")}</p>
        : !courses.length ? <p className="mt-4 text-body-md text-on-surface-variant">{t("You haven’t started any published courses yet. Explore courses to begin learning.")}</p>
        : <ul className="mt-4 flex flex-col gap-3">{courses.map(item => <li key={item.course.id} className="min-w-0 rounded-default border border-outline-variant bg-surface-container-low p-4">
          <h3 className="text-title-lg break-words"><Link href={`/courses/${encodeURIComponent(item.course.slug)}`} className="hover:underline"><WordPressTitle html={item.course.title} /></Link></h3>
          <p className="mt-2 text-body-md text-on-surface-variant">{item.total ? t(item.completed === item.total ? "Published lessons completed: {completed} / {total} · Course completed" : "Published lessons completed: {completed} / {total}", { count: item.total, completed: item.completed, total: item.total }) : t("No lessons are currently published for this course.")}</p>
          <Link href={item.lessonHref ?? `/courses/${encodeURIComponent(item.course.slug)}`} className="mt-3 inline-flex min-h-11 items-center text-label-lg text-primary underline underline-offset-4">{item.lessonHref ? t("Continue Course") : t("View Course")}</Link>
        </li>)}</ul>}
    </section>
  </PaperCard>;
}

function ProgressRing({ course, t, locale }: { course: StartedCourse; t: Translator; locale: Locale }) {
  const circumference = 2 * Math.PI * 44;
  const completed = course.total ? course.completed / course.total * circumference : 0;
  const started = course.total ? course.inProgress / course.total * circumference : 0;
  return <svg viewBox="0 0 112 112" className="course-progress-ring" role="img"
    aria-label={course.percent === null ? t("No published lessons") : t("{percent} complete: {completed} completed, {inProgress} in progress, {notStarted} not started", { percent: formatPercent(locale, course.percent / 100), completed: course.completed, inProgress: course.inProgress, notStarted: course.notStarted })}>
    <circle cx="56" cy="56" r="44" fill="none" stroke="currentColor" strokeWidth="10" className="course-progress-pending" />
    <g transform="rotate(-90 56 56)" fill="none" strokeWidth="10">
      {completed > 0 && <circle cx="56" cy="56" r="44" stroke="currentColor" strokeDasharray={`${completed} ${circumference}`} className="course-progress-completed" />}
      {started > 0 && <circle cx="56" cy="56" r="44" stroke="currentColor" strokeDasharray={`${started} ${circumference}`} strokeDashoffset={-completed} className="course-progress-started" />}
    </g>
    <text x="56" y="56" textAnchor="middle" dominantBaseline="central" fill="currentColor" className="font-mono font-semibold text-title-lg" aria-hidden="true">{course.percent === null ? "—" : formatPercent(locale, course.percent / 100)}</text>
  </svg>;
}

export function LearningProgress({ courses, available, t = createTranslator("en"), locale = "en" }: CourseProps) {
  return <PaperCard className="min-w-0 !p-4">
    <section aria-labelledby="learning-progress-heading">
      <h2 id="learning-progress-heading" className="font-headline text-headline-sm">{t("Learning Progress")}</h2>
      {!available ? <p className="mt-3 text-body-md">{t("Progress is unavailable. Refresh to retry.")}</p>
        : !courses.length ? <p className="mt-3 text-body-md text-on-surface-variant">{t("Your course progress will appear here when you start learning.")}</p>
        : <ul className="mt-4 flex flex-col gap-4">{courses.map(item => <li key={item.course.id} className="min-w-0 border-t border-outline-variant pt-4 first:border-0 first:pt-0">
          <h3 className="text-title-md break-words"><WordPressTitle html={item.course.title} /></h3>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <ProgressRing course={item} t={t} locale={locale} />
            {item.total ? <dl className="min-w-0 flex-1 space-y-2 text-body-md">
              <div className="flex items-center justify-between gap-2"><dt className="flex items-center gap-2"><span aria-hidden="true" className="course-progress-completed">●</span>{t("Completed")}</dt><dd className="font-mono text-label-sm">{formatNumber(locale, item.completed)}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="flex items-center gap-2"><span aria-hidden="true" className="course-progress-started">●</span>{t("In progress")}</dt><dd className="font-mono text-label-sm">{formatNumber(locale, item.inProgress)}</dd></div>
              <div className="flex items-center justify-between gap-2"><dt className="flex items-center gap-2"><span aria-hidden="true" className="course-progress-pending">●</span>{t("Not started")}</dt><dd className="font-mono text-label-sm">{formatNumber(locale, item.notStarted)}</dd></div>
            </dl> : <p className="flex-1 text-body-md text-on-surface-variant">{t("No published lessons")}</p>}
          </div>
        </li>)}</ul>}
    </section>
  </PaperCard>;
}
