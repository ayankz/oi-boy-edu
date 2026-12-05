import Link from "next/link";
import { ApplicationShell } from "@/widgets/application-shell";
import { requirePageSession } from "@/server/auth/session";

import { getUserProgress } from "@/server/learning/lesson-progress";
import { getCourses, getModules, getLessons } from "@/server/wordpress/client";
import { courseOutline } from "@/entities/learning-content";
import { indexProgress } from "@/entities/learning-progress";
import { WordPressTitle } from "@/shared/ui/index.server";

async function startedCourses() {
  const rows = await getUserProgress();
  if (!rows.length) return [];
  const [courses, modules, lessons] = await Promise.all([getCourses(), getModules(), getLessons()]);
  const outline = courseOutline(modules, lessons);
  const progress = indexProgress(rows);
  return courses.flatMap(course => {
    const entries = outline.filter(group => group.module.courseId === course.id)
      .flatMap(group => group.lessons.map(lesson => ({ lesson, module: group.module, row: progress.get(lesson.id) })));
    if (!entries.some(entry => entry.row)) return [];
    const unfinished = entries.filter(entry => entry.row?.status !== "completed");
    const started = unfinished.filter(entry => entry.row);
    started.sort((a, b) => b.row!.updatedAt.toMillis() - a.row!.updatedAt.toMillis());
    const next = started[0] ?? unfinished[0];
    const href = `/courses/${encodeURIComponent(course.slug)}`;
    return [{
      course, href, total: entries.length,
      completed: entries.length - unfinished.length,
      next,
      resume: next && `${href}/${encodeURIComponent(next.module.slug)}/${encodeURIComponent(next.lesson.slug)}`,
    }];
  });
}

export const runtime = "nodejs";

export default async function Home() {
  const session = await requirePageSession();
  const started = await startedCourses().catch(() => null);
  const userName = session.name?.trim().split(/\s+/)[0];
  return (
    <ApplicationShell section="Dashboard" userLabel={session.name || session.email || "Account"}>
      <div className="flex flex-col gap-4 lg:gap-8">
        <section aria-label="Welcome" className="flex flex-col gap-2">
          <h1 className="font-headline text-display-lg-mobile lg:text-display-lg">Welcome{started?.length ? " Back" : ""}{userName && <>, <span className="text-primary">{userName}</span></>}!</h1>
          <p className="max-w-prose text-body-md text-on-surface-variant lg:text-body-lg">Your study desk is ready. Pick up where you left off or learn at your own pace.</p>
        </section>

        <section aria-labelledby="continue-heading" className="on-charcoal charcoal-speckle rounded-lg border border-charcoal-soft bg-inverse-surface p-4 text-inverse-on-surface md:p-6 lg:p-8">
          <h2 id="continue-heading" className="font-headline text-headline-sm md:text-headline-md">Continue Learning</h2>
          <div aria-hidden="true" className="mt-1 h-0.5 w-40 bg-brand-orange" />
          {started === null ? <p className="mt-4 text-body-md text-surface-dim">Progress unavailable. Refresh to retry.</p> :
            started.length === 0 ? <div className="mt-4 flex flex-col items-start gap-4"><p className="text-body-md text-surface-dim">You haven’t started any courses yet. Explore courses to begin learning.</p><Link className="inline-flex min-h-11 items-center rounded-default bg-primary-container px-5 py-2.5 text-label-lg text-on-primary-container hover:bg-primary" href="/courses">Explore Courses</Link></div> :
            <ul className="mt-4 grid gap-4">{started.map(({ course, href, total, completed, resume, next }) => (
              <li key={course.id} className="flex flex-col items-start gap-3 border-t border-outline pt-4 first:border-0 first:pt-0">
                <span className="rounded-sm bg-primary-container px-2.5 py-1 text-label-md text-on-primary-container"><WordPressTitle html={course.title} /></span>
                {next && <><p className="font-mono text-label-sm text-surface-dim"><WordPressTitle html={next.module.title} /></p><h3 className="font-headline text-headline-sm md:text-headline-lg"><WordPressTitle html={next.lesson.title} /></h3></>}
                <p className="text-body-md text-surface-dim">{completed} of {total} lessons completed</p>
                <div className="flex flex-wrap gap-3">
                  {resume && <Link className="inline-flex min-h-11 items-center rounded-default bg-primary-container px-5 py-2.5 text-label-lg text-on-primary-container hover:bg-primary" href={resume}>Resume Lesson</Link>}
                  <Link className="inline-flex min-h-11 items-center rounded-default border border-outline px-5 py-2.5 text-label-lg hover:bg-charcoal-soft" href={href}>Course Outline</Link>
                </div>
              </li>
            ))}</ul>}
        </section>

        <div className="grid gap-4 md:gap-6 lg:grid-cols-12">
          <section aria-labelledby="plan-heading" className="rounded-lg border border-outline-variant bg-surface-bright p-4 md:p-6 lg:col-span-7">
            <h2 id="plan-heading" className="font-headline text-headline-sm md:text-headline-md">Today’s Learning Plan</h2>
            <div className="mt-4 rounded-lg border border-dashed border-outline bg-surface-container-low p-4">
              <p className="font-mono text-label-sm text-primary">Self-paced Learning</p>
              <p className="mt-2 text-title-md">Study at your own pace.</p>
              <p className="mt-1 text-body-md text-on-surface-variant">Choose a course or return to a lesson whenever you’re ready.</p>
            </div>
          </section>
          <section aria-labelledby="week-heading" className="rounded-lg border border-outline-variant bg-surface-bright p-4 md:p-6 lg:col-span-5">
            <h2 id="week-heading" className="font-headline text-headline-sm md:text-headline-md">Your Learning Week</h2>
            <p className="mt-4 text-body-md text-on-surface-variant">Weekly activity is not available yet. Your learning is self-paced.</p>
          </section>
        </div>

        <section aria-labelledby="actions-heading" className="flex flex-col gap-4">
          <h2 id="actions-heading" className="font-headline text-headline-sm md:text-headline-md">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Link href="/courses" className="flex min-h-24 flex-col justify-between gap-3 rounded-lg border border-outline-variant bg-surface-bright p-4 hover:border-on-surface"><span aria-hidden="true" className="material-symbols-outlined text-title-lg text-primary">menu_book</span><span className="text-title-md">Explore Courses</span></Link>
          </div>
        </section>
      </div>
    </ApplicationShell>
  );
}
