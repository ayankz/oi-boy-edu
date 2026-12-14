import Link from "next/link";
import { ApplicationShell } from "@/widgets/application-shell";
import { ContinueLearning, MyCourses, LearningProgress, RefreshProgress } from "@/widgets/learning-dashboard/index.server";
import { requirePageSession } from "@/server/auth/session";
import { getDashboardData } from "@/server/learning/dashboard";
import { startedCourseSummaries, mostRecentLesson } from "@/server/learning/course-projections";
import { courseOutline } from "@/entities/learning-content";
import "./dashboard.css";

export default async function Home() {
  const session = await requirePageSession();
  const data = await getDashboardData();
  const { catalog, progress } = data;
  const userName = session.name?.trim().split(/\s+/)[0];
  const summaries = catalog && progress ? startedCourseSummaries(catalog.courses, courseOutline(catalog.modules, catalog.lessons), progress) : [];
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
  return <ApplicationShell section="Dashboard" userLabel={session.name || session.email || "Account"}>
    <div className="learning-dashboard flex flex-col gap-6">
      <RefreshProgress />
      <section aria-label="Welcome" className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="mb-1 font-mono text-label-sm text-primary">LEARN AT YOUR OWN PACE</p>
          <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg">Welcome{userName && <>, <span className="text-primary">{userName}</span></>}!</h1>
          <p className="mt-2 text-body-md text-on-surface-variant">A little focus. A little progress. Your next step starts here.</p></div>
        <Link className="inline-flex min-h-11 items-center text-label-lg text-primary underline underline-offset-4" href="/courses">Explore Courses</Link>
      </section>
      {progress === null && <p role="alert" className="text-body-md text-error">Progress unavailable. Refresh to retry; completion is not shown as zero.</p>}
      <div className="dashboard-layout">
        <div className="dashboard-main flex min-w-0 flex-col gap-4">
          <ContinueLearning lesson={resume} />
          <MyCourses courses={courses} available={available} />
          {!catalog && <p role="alert" className="text-body-md text-error">Published courses could not be loaded. Refresh to retry.</p>}
        </div>
        <aside className="dashboard-secondary" aria-label="Learning overview">
          <LearningProgress courses={courses} available={available} />
        </aside>
      </div>
    </div>
  </ApplicationShell>;
}
