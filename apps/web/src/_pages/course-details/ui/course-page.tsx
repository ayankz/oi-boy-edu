import { formatPercent, type Locale, type Translator } from "@/shared/i18n";
import { getLocale, getTranslations } from "@/shared/i18n/index.server";
import Link from "next/link";
import { AccentMessage } from "@/shared/ui";
import sanitizeHtml from "sanitize-html";
import { decodeHTML } from "entities";
import { notFound } from "next/navigation";
import { requirePageSession } from "@/server/auth/session";
import { getCourseBySlug, getLessons, getModulesByCourseId } from "@/server/wordpress/client";
import { getUserProgress } from "@/server/learning/lesson-progress";
import { courseOutline } from "@/entities/learning-content";
import { completedCount, indexProgress, lessonStatus } from "@/entities/learning-progress";
import { WordPressContent, WordPressTitle } from "@/shared/ui/index.server";
import { courseEntries, mostRecentLesson } from "@/server/learning/course-projections";

export default async function CoursePage({ params }: PageProps<"/courses/[courseSlug]">) {
  await requirePageSession();
  const t = await getTranslations();
  const locale = await getLocale();
  const { courseSlug } = await params;
  const course = await getCourseBySlug(courseSlug);
  if (!course) notFound();

  const [modules, lessons] = await Promise.all([getModulesByCourseId(course.id), getLessons()]);
  const outline = courseOutline(modules, lessons);
  const courseLessons = outline.flatMap(group => group.lessons);
  const progress = await getUserProgress(courseLessons.map(lesson => lesson.id)).then(indexProgress).catch(() => null);
  const coursePath = `/courses/${encodeURIComponent(course.slug)}`;
  const entries = courseEntries(outline, progress);
  const active = mostRecentLesson(entries.filter(entry => entry.row?.status === "in_progress"));
  const next = active ?? entries.find(entry => !entry.row);
  const started = entries.some(entry => entry.row);
  const completed = progress ? completedCount(courseLessons, progress) : 0;
  const percent = courseLessons.length ? Math.round(completed / courseLessons.length * 100) : 0;
  const resume = progress ? next : undefined;
  const defaultModuleId = resume?.module.id ?? outline.find(group => group.lessons.length)?.module.id;
  const lessonPath = (moduleSlug: string, lessonSlug: string) => `${coursePath}/${encodeURIComponent(moduleSlug)}/${encodeURIComponent(lessonSlug)}`;

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
      <nav aria-label={t("Breadcrumb")} className="flex flex-wrap items-center gap-2 text-label-md text-on-surface-variant">
        <Link className="hover:underline" href="/courses">{t("Courses")}</Link><span aria-hidden="true">/</span><span aria-current="page" className="text-on-surface"><WordPressTitle html={course.title} /></span>
      </nav>
      <section aria-label={t("Course overview")} className="charcoal-speckle on-charcoal rounded-lg border border-charcoal-soft bg-inverse-surface p-4 text-inverse-on-surface lg:p-6">
        <div className="flex flex-wrap items-center gap-4 lg:gap-6">
          <div aria-hidden="true" className="h-20 w-20 shrink-0 rounded-lg border border-charcoal-soft bg-paper-warm bg-[url('/catalog-books.jpg')] bg-cover bg-center md:h-44 md:w-[30%] lg:h-48 lg:w-[23%]" />
          <div className="min-w-0 flex-1"><h1 className="font-headline text-display-lg-mobile wrap-anywhere md:text-headline-lg"><WordPressTitle html={course.title} /></h1>
            <div className="mt-2 hidden text-body-md text-surface-dim md:block"><WordPressContent html={course.descriptionHtml} /></div>
            <div className="mt-4 hidden md:block"><ProgressAndAction t={t} locale={locale} progressAvailable={!!progress} total={courseLessons.length} completed={completed} percent={percent} resumeHref={resume ? lessonPath(resume.module.slug, resume.lesson.slug) : undefined} started={started} /></div>
          </div>
        </div>
        <div className="mt-4 space-y-4 md:hidden"><div className="text-body-md text-surface-dim"><WordPressContent html={course.descriptionHtml} /></div><ProgressAndAction t={t} locale={locale} progressAvailable={!!progress} total={courseLessons.length} completed={completed} percent={percent} resumeHref={resume ? lessonPath(resume.module.slug, resume.lesson.slug) : undefined} started={started} /></div>
      </section>
      <section aria-labelledby="curriculum-heading" className="flex flex-col gap-3 lg:gap-4">
        <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2.5"><h2 id="curriculum-heading" className="font-headline text-headline-sm md:text-headline-md"><span className="hidden md:inline">{t("Course Curriculum")}</span><span className="md:hidden">{t("Curriculum")}</span></h2><svg aria-hidden="true" className="hidden text-brand-orange lg:block" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2 10L10 3M5 14L15 10M7 18L14 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></div><span className="text-right font-mono text-label-sm text-on-surface-variant">{t("Modules: {count}", { count: modules.length })}<span className="hidden md:inline"> • {t("Lessons: {count}", { count: courseLessons.length })}</span></span></div>
        {outline.length === 0 ? <p>{t("No modules are published for this course yet.")}</p> : outline.map(({ module, lessons }, index) => <details key={module.id} open={module.id === defaultModuleId || undefined} className="group overflow-hidden rounded-lg border border-outline-variant bg-surface-bright open:border-on-surface">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary md:px-4 lg:px-6 lg:py-4 [&::-webkit-details-marker]:hidden group-open:bg-surface-container-low">
            <span className="flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:gap-3"><span className="font-mono text-label-sm text-primary md:rounded-sm md:border md:border-outline-variant md:bg-surface-container md:px-2.5 md:py-1 md:text-on-surface md:group-open:border-inverse-surface md:group-open:bg-inverse-surface md:group-open:text-inverse-on-surface">{t("Module {number}", { number: String(index + 1).padStart(2, "0") })} <span className="md:hidden"> • {t("Module lessons: {count}", { count: lessons.length })}</span>{progress && <span className="md:hidden"> • {completedCount(lessons, progress)} / {lessons.length}</span>}</span><span role="heading" aria-level={3} className="font-title text-title-md wrap-anywhere lg:text-title-lg"><WordPressTitle html={module.title} /></span></span>
            <span className="flex shrink-0 items-center gap-3"><span className="hidden font-mono text-label-sm text-on-surface-variant md:inline">{t("Module lessons: {count}", { count: lessons.length })}</span>{progress && <span className="hidden font-mono text-label-sm text-on-surface-variant md:inline lg:rounded-sm lg:border lg:border-outline-variant lg:bg-surface-container-low lg:px-2.5 lg:py-0.5 lg:font-label lg:text-label-md">{t("Completed: {completed} / {total}", { completed: completedCount(lessons, progress), total: lessons.length })}</span>}<span aria-hidden="true" className="text-xl group-open:rotate-180">⌄</span></span>
          </summary>
          <div className="divide-y divide-outline-variant border-t border-outline-variant">
            {lessons.length === 0 ? <p className="p-4 text-body-md">{t("No lessons are published for this module yet.")}</p> : lessons.map(lesson => {
              const status = progress ? lessonStatus(progress.get(lesson.id)) : null;
              const label = status === "Completed" ? t("Review Lesson") : status === "In progress" ? t("Continue Lesson") : status === "Not started" ? t("Start Lesson") : t("View Lesson");
              const title = decodeHTML(sanitizeHtml(lesson.title, { allowedTags: [], allowedAttributes: {} })).trim();
              const unit = title.match(/^(unit\s+\d+)\s*[-–—:]\s*(.+)$/i);
              const stages = [lesson.explanationHtml && t("Explanation"), lesson.practice.length > 0 && t("Practice"), lesson.quiz.length > 0 && t("Quiz")].filter(Boolean).join(" • ");
              return <div key={lesson.id} className={`flex flex-col gap-2.5 p-3.5 md:flex-row md:items-center md:justify-between md:gap-3 md:px-4 md:py-3 lg:gap-4 lg:px-6 lg:py-3.5 ${status === "In progress" ? "border-l-4 border-primary-container bg-surface-container-low" : ""}`}>
                <div className="flex min-w-0 items-start justify-between gap-2 md:items-center md:justify-start md:gap-3.5"><div className="flex min-w-0 items-start gap-2.5 md:items-center md:gap-3.5">
                  <span aria-hidden="true" className={`mt-0.5 shrink-0 md:mt-0 ${status === "Not started" || !status ? "text-outline" : "text-primary"}`}><StatusIcon status={status} /></span>
                  <div className="min-w-0"><p className="font-title text-title-md wrap-anywhere lg:flex lg:items-center lg:gap-3">{unit ? <><span className="hidden shrink-0 font-mono text-label-sm text-on-surface-variant lg:inline">{unit[1]}</span><span className="lg:hidden">{unit[1]} — </span><span>{unit[2]}</span></> : title}</p>{stages && <p className="font-mono text-label-sm text-on-surface-variant lg:hidden">{stages}</p>}</div>
                </div><StatusBadge t={t} status={status} className="md:hidden" /></div>
                <div className="flex items-center gap-2 md:shrink-0 lg:gap-4">{stages && <span className="hidden font-mono text-label-sm text-on-surface-variant lg:inline">{stages}</span>}<StatusBadge t={t} status={status} className="hidden md:inline-block" /><Link href={lessonPath(module.slug, lesson.slug)} className={`flex min-h-11 items-center justify-center rounded-default px-3 py-1.5 text-center text-label-md max-md:w-full md:min-h-0 lg:px-3.5 ${status === "In progress" ? "bg-primary-container text-on-primary-container hover:bg-primary" : status === "Not started" ? "bg-inverse-surface text-inverse-on-surface hover:bg-charcoal-soft" : "border border-outline-variant bg-surface-bright hover:bg-surface-container"}`}>{label}</Link></div>
              </div>;
            })}
          </div>
        </details>)}
      </section>
    </div>
  );
}

function ProgressAndAction({ t, locale, progressAvailable, total, completed, percent, resumeHref, started }: { t: Translator; locale: Locale; progressAvailable: boolean; total: number; completed: number; percent: number; resumeHref?: string; started: boolean }) {
  if (!progressAvailable) return <p role="status" className="text-body-md text-surface-dim">{t("Progress unavailable. Refresh to retry.")}</p>;
  return <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:border-t lg:border-charcoal-soft lg:pt-3"><div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:max-w-md"><div className="flex justify-between gap-3 text-label-md"><span className="text-brand-orange"><AccentMessage message={t("{percent} complete", { percent: formatPercent(locale, percent / 100) })} accentClassName="" /></span><span className="font-mono text-label-sm text-surface-dim">{t("Lessons completed: {completed} / {total}", { count: total, completed, total })}</span></div><progress aria-label={t("Course progress")} value={completed} max={total || 1} className="h-2 w-full appearance-none overflow-hidden rounded-full bg-charcoal-soft [&::-moz-progress-bar]:bg-brand-orange [&::-webkit-progress-bar]:bg-charcoal-soft [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-brand-orange" /></div>{resumeHref && <Link href={resumeHref} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-default bg-primary-container px-5 py-2.5 text-label-lg text-on-primary-container hover:bg-primary"><span aria-hidden="true">▶</span>{started ? t("Continue Learning") : t("Start Course")}</Link>}</div>;
}

function StatusIcon({ status }: { status: string | null }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9" />{status === "Completed" ? <path d="m8 12 2.5 2.5L16 9" strokeLinecap="round" strokeLinejoin="round" /> : status === "In progress" ? <path d="m10 8 6 4-6 4V8Z" fill="currentColor" stroke="none" /> : null}</svg>;
}

function StatusBadge({ status, className, t }: { status: string | null; className: string; t: Translator }) {
  const colors = status === "In progress" ? "border-primary-container bg-surface-bright text-primary" : status === "Completed" ? "border-transparent bg-surface-container text-on-surface" : "border-outline-variant bg-surface-container-low text-on-surface-variant";
  return <span className={`shrink-0 rounded-sm border px-2 py-0.5 text-label-md whitespace-nowrap ${colors} ${className}`}>{status === "In progress" ? t("In Progress") : status === "Not started" ? t("Not Started") : status ? t(status as "Completed" | "In progress" | "Not started") : t("Progress unavailable")}</span>;
}
