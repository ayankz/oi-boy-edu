import { getLocale, getTranslations } from "@/shared/i18n/index.server";
import Link from "next/link";
import { AccentMessage } from "@/shared/ui";
import { ApplicationShell } from "@/widgets/application-shell";
import { ContinueLearning, MyCourses, LearningProgress, RefreshProgress } from "@/widgets/learning-dashboard/index.server";
import { CourseCard } from "@/widgets/course-catalog";
import { requirePageSession } from "@/server/auth/session";
import { getDashboardData } from "@/server/learning/dashboard";
import { catalogCards, startedCourseSummaries, mostRecentLesson } from "@/server/learning/course-projections";
import { courseOutline } from "@/entities/learning-content";
import { indexProgress } from "@/entities/learning-progress";
import "./dashboard.css";

export default async function Home() {
  const session = await requirePageSession();
  const t = await getTranslations();
  const locale = await getLocale();
  const data = await getDashboardData();
  const { catalog, progress } = data;
  const isNewUser = progress !== null && progress.length === 0;
  const hasStarted = progress !== null && progress.length > 0;
  const userName = session.name?.trim().split(/\s+/)[0];
  const outline = catalog ? courseOutline(catalog.modules, catalog.lessons) : [];
  const summaries = catalog && progress ? startedCourseSummaries(catalog.courses, outline, progress) : [];
  const availableCourses = isNewUser && catalog && progress ? catalogCards(catalog.courses, outline, indexProgress(progress)) : [];
  const active = mostRecentLesson(summaries.flatMap(summary => summary.next?.row?.status === "in_progress" ? [summary.next] : []));
  const selected = active ? summaries.find(summary => summary.course.id === active.module.courseId) : summaries.find(summary => summary.next);
  const recent = active ?? selected?.next;
  const lessonHref = (courseSlug: string, moduleSlug: string, lessonSlug: string) =>
    `/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(moduleSlug)}/${encodeURIComponent(lessonSlug)}`;
  const resume = recent && selected ? { title: recent.lesson.title, moduleTitle: recent.module.title, courseTitle: selected.course.title,
    href: lessonHref(selected.course.slug, recent.module.slug, recent.lesson.slug) } : null;
  const courses = summaries.map(summary => ({ ...summary,
    lessonHref: summary.next ? lessonHref(summary.course.slug, summary.next.module.slug, summary.next.lesson.slug) : null }));
  const available = catalog !== null && progress !== null;
  return <ApplicationShell section="Dashboard" userLabel={session.name || session.email || t("Account")}>
    <div className="learning-dashboard flex flex-col gap-6">
      <RefreshProgress />
      <section aria-label={t("Welcome")} className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="mb-1 font-label text-label-sm text-primary">{t("LEARN AT YOUR OWN PACE")}</p>
          <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg">{userName ? <AccentMessage message={t(hasStarted ? "Welcome back, <accent>{name}</accent>!" : "Welcome, <accent>{name}</accent>!", { name: userName })} accentClassName="text-primary" /> : t(hasStarted ? "Welcome back!" : "Welcome!")}</h1>
          <p className="mt-2 text-body-md text-on-surface-variant">{isNewUser ? t("Choose a course below and start learning at your own pace.") : t("A little focus. A little progress. Your next step starts here.")}</p></div>
        {hasStarted && <Link className="inline-flex min-h-11 items-center text-label-lg text-primary underline underline-offset-4" href="/courses">{t("Explore Courses")}</Link>}
      </section>
      {progress === null && <p role="alert" className="text-body-md text-error">{t("Progress unavailable. Refresh to retry; completion is not shown as zero.")}</p>}
      {isNewUser ? <section aria-labelledby="available-courses-heading" className="min-w-0 space-y-4">
        <h2 id="available-courses-heading" className="font-headline text-headline-sm md:text-headline-md">{t("Available Courses")}</h2>
        {!catalog ? <p role="alert" className="text-body-md text-error">{t("Published courses could not be loaded. Refresh to retry.")}</p>
          : availableCourses.length ? <div className="grid items-stretch gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 lg:gap-6">
            {availableCourses.map(course => <CourseCard key={course.href} course={course} headingLevel={3} />)}
          </div> : <p role="status" className="text-body-md text-on-surface-variant">{t("No courses are published yet.")}</p>}
      </section> : hasStarted && <div className="dashboard-layout">
        <div className="dashboard-main flex min-w-0 flex-col gap-4">
          <ContinueLearning lesson={resume} t={t} />
          <MyCourses courses={courses} available={available} t={t} />
          {!catalog && <p role="alert" className="text-body-md text-error">{t("Published courses could not be loaded. Refresh to retry.")}</p>}
        </div>
        <aside className="dashboard-secondary" aria-label={t("Learning overview")}>
          <LearningProgress courses={courses} available={available} t={t} locale={locale} />
        </aside>
      </div>}
    </div>
  </ApplicationShell>;
}
