import Link from "next/link";
import { ApplicationShell } from "@/widgets/application-shell";
import { DailyAssignments, LearningWeek, ContinueLearning } from "@/widgets/learning-dashboard/index.server";
import { LearningPlanEditor } from "@/features/edit-learning-plan";
import { PaperCard } from "@/shared/ui";
import { wordpressTitleText } from "@/shared/lib/index.server";
import { requirePageSession } from "@/server/auth/session";
import { getDashboardData } from "@/server/learning/dashboard";
import { courseEntries, mostRecentLesson } from "@/server/learning/course-projections";
import { courseOutline } from "@/entities/learning-content";
import { indexProgress } from "@/entities/learning-progress";
import { learningWeek } from "@/entities/learning-plan";
import { saveDashboardPlan } from "../actions";
import "./dashboard.css";

export default async function Home() {
  const session = await requirePageSession();
  const data = await getDashboardData();
  const { plan, catalog, progress, day } = data;
  const userName = session.name?.trim().split(/\s+/)[0];
  const entries = catalog ? courseEntries(courseOutline(catalog.modules, catalog.lessons), progress ? indexProgress(progress) : null) : [];
  // Resume depends on course Progress, never on today's assignments, goal or weekday.
  const recent = mostRecentLesson(entries.filter(entry => entry.row?.status === "in_progress"))
    ?? entries.find(entry => entry.row?.status !== "completed" && entries.some(started => started.module.courseId === entry.module.courseId && started.row));
  const course = recent && catalog?.courses.find(course => course.id === recent.module.courseId);
  const resume = recent && course ? { title: recent.lesson.title, moduleTitle: recent.module.title, courseTitle: course.title,
    href: `/courses/${encodeURIComponent(course.slug)}/${encodeURIComponent(recent.module.slug)}/${encodeURIComponent(recent.lesson.slug)}` } : null;
  const days = plan ? learningWeek(plan, [...data.history, day], progress, new Date(data.now), data.dayAvailable) : [];
  return <ApplicationShell section="Dashboard" userLabel={session.name || session.email || "Account"}>
    <div className="learning-dashboard flex flex-col gap-6">
      <section aria-label="Welcome" className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="mb-1 font-mono text-label-sm text-primary">LEARN AT YOUR OWN PACE</p>
          <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg">Welcome{userName && <>, <span className="text-primary">{userName}</span></>}!</h1>
          <p className="mt-2 text-body-md text-on-surface-variant">A little focus. A little progress. Your next step starts here.</p></div>
        <Link className="inline-flex min-h-11 items-center text-label-lg text-primary underline underline-offset-4" href="/courses">Explore Courses</Link>
      </section>
      {progress === null && <p role="alert" className="text-body-md text-error">Progress unavailable. Refresh to retry; completion is not shown as zero.</p>}
      <div className="dashboard-layout">
        <PaperCard className="dashboard-main min-w-0 !p-4 md:!p-6">
          <LearningPlanEditor plan={plan} courses={catalog?.courses.map(course => ({ id: course.id, title: wordpressTitleText(course.title) })) ?? []}
            saveAction={saveDashboardPlan} editable={!!catalog && data.planAvailable}>
            <DailyAssignments day={day} plan={plan} catalog={catalog} progress={progress} available={data.planAvailable && data.dayAvailable} />
          </LearningPlanEditor>
          {!catalog && <p role="alert" className="mt-4 text-body-md text-error">Published courses could not be loaded. Refresh to retry.</p>}
        </PaperCard>
        <aside className="dashboard-secondary" aria-label="Learning overview">
          <LearningWeek days={days} timeZone={plan?.timeZone} available={data.historyAvailable && data.dayAvailable} />
          <ContinueLearning lesson={resume} />
        </aside>
      </div>
    </div>
  </ApplicationShell>;
}
