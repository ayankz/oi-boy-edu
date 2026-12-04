import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePageSession } from "@/lib/firebase/session";
import { getCourseBySlug, getLessons, getModulesByCourseId } from "@/lib/wordpress/client";
import { getUserProgress } from "@/lib/firebase/lesson-progress";
import { completedCount, courseOutline, indexProgress, lessonStatus } from "../../../lib/course-progress";
import { WordPressContent, WordPressTitle } from "../wordpress-content";

export default async function CoursePage({ params }: PageProps<"/courses/[courseSlug]">) {
  await requirePageSession();
  const { courseSlug } = await params;
  const course = await getCourseBySlug(courseSlug);
  if (!course) notFound();

  const [modules, lessons] = await Promise.all([getModulesByCourseId(course.id), getLessons()]);
  const outline = courseOutline(modules, lessons);
  const courseLessons = outline.flatMap(group => group.lessons);
  const progress = await getUserProgress(courseLessons.map(lesson => lesson.id)).then(indexProgress).catch(() => null);
  const coursePath = `/courses/${encodeURIComponent(course.slug)}`;
  const entries = outline.flatMap(({ module, lessons }) => lessons.map(lesson => ({ module, lesson, row: progress?.get(lesson.id) })));
  const active = entries.filter(entry => entry.row?.status === "in_progress")
    .sort((a, b) => b.row!.updatedAt.toMillis() - a.row!.updatedAt.toMillis())[0];
  const next = active ?? entries.find(entry => !entry.row);
  const started = entries.some(entry => entry.row);
  const completed = progress ? completedCount(courseLessons, progress) : 0;
  const percent = courseLessons.length ? Math.round(completed / courseLessons.length * 100) : 0;
  const resume = progress ? next : undefined;
  const defaultModuleId = resume?.module.id ?? outline.find(group => group.lessons.length)?.module.id;
  const lessonPath = (moduleSlug: string, lessonSlug: string) => `${coursePath}/${encodeURIComponent(moduleSlug)}/${encodeURIComponent(lessonSlug)}`;

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-label-md text-on-surface-variant">
        <Link className="hover:underline" href="/courses">Courses</Link><span aria-hidden="true">/</span><span aria-current="page" className="text-on-surface"><WordPressTitle html={course.title} /></span>
      </nav>
      <section aria-label="Course overview" className="charcoal-speckle on-charcoal rounded-lg border border-charcoal-soft bg-inverse-surface p-4 text-inverse-on-surface lg:p-6">
        <div className="flex flex-wrap items-center gap-4 lg:gap-6">
          <div aria-hidden="true" className="h-20 w-20 shrink-0 rounded-lg border border-charcoal-soft bg-paper-warm bg-[url('/catalog-books.jpg')] bg-cover bg-center md:h-40 md:w-[30%] lg:h-44 lg:w-[23%]" />
          <div className="min-w-0 flex-1"><h1 className="font-headline text-display-lg-mobile wrap-anywhere md:text-headline-lg"><WordPressTitle html={course.title} /></h1>
            <div className="mt-2 hidden text-body-md text-surface-dim md:block"><WordPressContent html={course.descriptionHtml} /></div>
            <div className="mt-4 hidden md:block"><ProgressAndAction progressAvailable={!!progress} total={courseLessons.length} completed={completed} percent={percent} resumeHref={resume ? lessonPath(resume.module.slug, resume.lesson.slug) : undefined} started={started} /></div>
          </div>
        </div>
        <div className="mt-4 space-y-4 md:hidden"><div className="text-body-md text-surface-dim"><WordPressContent html={course.descriptionHtml} /></div><ProgressAndAction progressAvailable={!!progress} total={courseLessons.length} completed={completed} percent={percent} resumeHref={resume ? lessonPath(resume.module.slug, resume.lesson.slug) : undefined} started={started} /></div>
      </section>
      <section aria-labelledby="curriculum-heading" className="flex flex-col gap-3 lg:gap-4">
        <div className="flex items-center justify-between gap-3"><h2 id="curriculum-heading" className="font-headline text-headline-sm md:text-headline-md"><span className="hidden md:inline">Course </span>Curriculum</h2><span className="text-right font-mono text-label-sm text-on-surface-variant">{modules.length} {modules.length === 1 ? "Module" : "Modules"}<span className="hidden md:inline"> • {courseLessons.length} {courseLessons.length === 1 ? "Lesson" : "Lessons"}</span></span></div>
        {outline.length === 0 ? <p>No modules are published for this course yet.</p> : outline.map(({ module, lessons }, index) => <details key={module.id} open={module.id === defaultModuleId || undefined} className="group overflow-hidden rounded-lg border border-outline-variant bg-surface-bright open:border-on-surface">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary md:px-4 lg:px-6 lg:py-4 [&::-webkit-details-marker]:hidden group-open:bg-surface-container-low">
            <span className="flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:gap-3"><span className="font-mono text-label-sm text-primary md:rounded-sm md:border md:border-outline-variant md:bg-surface-container md:px-2.5 md:py-1 md:text-on-surface">Module {String(index + 1).padStart(2, "0")} <span className="md:hidden">• {progress ? `${completedCount(lessons, progress)} / ${lessons.length}` : `${lessons.length} lessons`}</span></span><span role="heading" aria-level={3} className="font-title text-title-md wrap-anywhere lg:text-title-lg"><WordPressTitle html={module.title} /></span></span>
            <span className="flex shrink-0 items-center gap-3"><span className="hidden font-mono text-label-sm text-on-surface-variant md:inline">{progress ? `${completedCount(lessons, progress)} / ${lessons.length} completed` : `${lessons.length} lessons`}</span><span aria-hidden="true" className="text-xl group-open:rotate-180">⌄</span></span>
          </summary>
          <div className="divide-y divide-outline-variant border-t border-outline-variant">
            {lessons.length === 0 ? <p className="p-4 text-body-md">No lessons are published for this module yet.</p> : lessons.map(lesson => {
              const status = progress ? lessonStatus(progress.get(lesson.id)) : null;
              const label = status === "Completed" ? "Review Lesson" : status === "In progress" ? "Continue Lesson" : status === "Not started" ? "Start Lesson" : "View Lesson";
              return <div key={lesson.id} className={`flex flex-col gap-2.5 p-3.5 md:flex-row md:items-center md:justify-between md:gap-3 md:px-4 lg:px-6 ${status === "In progress" ? "border-l-4 border-primary-container bg-surface-container-low" : ""}`}>
                <div className="flex min-w-0 items-start gap-3"><span aria-hidden="true" className="shrink-0 text-primary">{status === "Completed" ? "●" : status === "In progress" ? "◉" : "○"}</span><div className="min-w-0"><p className="font-title text-title-md wrap-anywhere"><WordPressTitle html={lesson.title} /></p></div></div>
                <div className="flex items-center gap-2 max-md:pl-6"><span className="mr-auto rounded-sm border border-outline-variant bg-surface-container-low px-2 py-0.5 text-label-md whitespace-nowrap">{status ?? "Progress unavailable"}</span><Link href={lessonPath(module.slug, lesson.slug)} className={`min-h-11 rounded-default px-3 py-2.5 text-center text-label-md max-md:flex-1 ${status === "In progress" ? "bg-primary-container text-on-primary-container hover:bg-primary" : "border border-outline-variant bg-surface-bright hover:bg-surface-container"}`}>{label}</Link></div>
              </div>;
            })}
            <p className="px-4 py-2 text-label-md"><Link className="underline" href={`${coursePath}/${encodeURIComponent(module.slug)}`}>View module</Link></p>
          </div>
        </details>)}
      </section>
    </div>
  );
}

function ProgressAndAction({ progressAvailable, total, completed, percent, resumeHref, started }: { progressAvailable: boolean; total: number; completed: number; percent: number; resumeHref?: string; started: boolean }) {
  if (!progressAvailable) return <p role="status" className="text-body-md text-surface-dim">Progress unavailable. Refresh to retry.</p>;
  return <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:border-t lg:border-charcoal-soft lg:pt-3"><div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:max-w-md"><div className="flex justify-between gap-3 text-label-md"><span className="text-brand-orange">{percent}% Complete</span><span className="font-mono text-label-sm text-surface-dim">{completed} of {total} lessons completed</span></div><progress aria-label="Course progress" value={completed} max={total || 1} className="h-2 w-full appearance-none overflow-hidden rounded-full bg-charcoal-soft [&::-moz-progress-bar]:bg-brand-orange [&::-webkit-progress-bar]:bg-charcoal-soft [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-brand-orange" /></div>{resumeHref && <Link href={resumeHref} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-default bg-primary-container px-5 py-2.5 text-label-lg text-on-primary-container hover:bg-primary"><span aria-hidden="true">▶</span>{started ? "Continue Learning" : "Start Course"}</Link>}</div>;
}
