import { createTranslator, formatDate, type Locale, type Translator } from "@/shared/i18n";
import Link from "next/link";
import { PaperCard } from "@/shared/ui";
import { WordPressTitle } from "@/shared/ui/index.server";
import { indexProgress, lessonStatus, type LessonProgress } from "@/entities/learning-progress";
import type { Course, Module, Lesson } from "@/entities/learning-content";
import type { DailyPlan, LearningPlan, WeekDay } from "@/entities/learning-plan";

export function DailyAssignments({ day, plan, available, catalog, progress, t = createTranslator("en"), locale = "en" }: {
  t?: Translator; locale?: Locale; day: DailyPlan | null; plan: LearningPlan | null; available: boolean;
  catalog: { courses: Course[]; modules: Module[]; lessons: Lesson[] } | null; progress: LessonProgress[] | null;
}) {
  if (!available) return <p role="alert" className="text-body-md">{t("Your daily plan is unavailable. Refresh to retry; your saved settings have not been changed.")}</p>;
  if (!plan?.courses.length && !day?.courses.some(course => course.lessons.length)) return <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low p-5">
    <h3 className="text-title-lg">{t("Make room for learning.")}</h3><p className="mt-2 text-body-lg text-on-surface-variant">{t("Choose your courses, study days and daily pace to create a plan that works for you.")}</p>
  </div>;
  if (!day) return <p className="text-body-md">{t("Your plan is being prepared. Refresh to retry.")}</p>;
  const total = day.courses.reduce((sum, course) => sum + course.lessons.length, 0);
  const rows = progress ? indexProgress(progress) : null;
  const rowFor = (courseId: number, moduleId: number, lessonId: number) => {
    const row = rows?.get(lessonId);
    return row?.courseId === courseId && row.moduleId === moduleId ? row : undefined;
  };
  const completed = rows ? day.courses.reduce((sum, course) => sum + course.lessons.filter(lesson => rowFor(course.courseId, lesson.moduleId, lesson.lessonId)?.status === "completed").length, 0) : null;
  return <div className="flex flex-col gap-5">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-4">
      <p className="font-mono text-label-sm text-on-surface-variant">{formatDate(locale, day.date)} · {day.timeZone}</p>
      {total > 0 && <p className="rounded-default bg-surface-container px-2.5 py-1 font-mono text-label-sm">{completed === null ? t("Completion unavailable") : t("Completed: {completed} / {total}", { completed, total })}</p>}
    </div>
    {!total && <div className="rounded-default bg-surface-container-low p-4"><h3 className="text-title-md">{day.courses.length ? t("No lessons to assign today") : t("A little breathing room.")}</h3>
      <p className="mt-1 text-body-md text-on-surface-variant">{day.courses.length ? t("Your scheduled courses have no available unfinished lessons. You can review a course at your own pace.") : t("No assignments were formed for this saved day. You can still study any course at your own pace.")}</p></div>}
    {total > 0 && completed === total && <p role="status" className="rounded-default border border-primary-container bg-surface-container-low p-3 text-body-md">{t("Today’s daily lesson goal is reached. Keep learning at your own pace; your saved plan stays the same.")}</p>}
    {!catalog && <p role="alert" className="text-body-md text-error">{t("Course content is unavailable. Saved assignments are preserved; refresh to retry.")}</p>}
    {total > 0 && day.courses.map(group => {
      const course = catalog?.courses.find(course => course.id === group.courseId);
      return <section key={group.courseId} aria-label={course ? undefined : t("Unavailable course")} className="min-w-0">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-title-lg break-words">{course ? <Link href={`/courses/${encodeURIComponent(course.slug)}`} className="hover:underline"><WordPressTitle html={course.title} /></Link> : t("Course unavailable")}</h3><span className="font-mono text-label-sm text-on-surface-variant">{t("Assigned: {count}", { count: group.lessons.length })}</span></div>
        {!group.lessons.length && <p className="text-body-md text-on-surface-variant">{t("No unfinished lessons available for this course.")}</p>}
        <ul className="flex flex-col gap-2">{group.lessons.map(assignment => {
          const parentModule = catalog?.modules.find(item => item.id === assignment.moduleId && item.courseId === group.courseId);
          const lesson = catalog?.lessons.find(lesson => lesson.id === assignment.lessonId && lesson.moduleId === assignment.moduleId);
          const valid = course && parentModule && lesson;
          const status = rows ? lessonStatus(rowFor(group.courseId, assignment.moduleId, assignment.lessonId)) : "Status unavailable";
          const href = valid ? `/courses/${encodeURIComponent(course.slug)}/${encodeURIComponent(parentModule.slug)}/${encodeURIComponent(lesson.slug)}` : null;
          return <li key={assignment.lessonId} className={`task-row flex min-w-0 flex-wrap items-center gap-3 rounded-default border p-3 md:p-4 ${status === "In progress" ? "border-primary-container bg-surface-bright" : "border-outline-variant bg-surface-container-low"}`}>
            <span aria-hidden="true" className="w-5 shrink-0 text-center text-title-lg text-primary">{status === "Completed" ? "✓" : status === "In progress" ? "◐" : "○"}</span>
            <div className="min-w-0 flex-1 basis-36"><p className="mb-1 text-label-md text-on-surface-variant">{parentModule && <WordPressTitle html={parentModule.title} />}</p>
              <h4 className="text-title-md break-words">{valid ? <WordPressTitle html={lesson.title} /> : t("Assigned lesson unavailable")}</h4>
              <p className="mt-1 text-label-md text-on-surface-variant">{t(status)}{!valid && (catalog ? t(" · Not currently published") : t(" · Content unavailable"))}</p></div>
            {href && <Link className={`inline-flex min-h-11 items-center justify-center rounded-default px-4 py-2 text-label-lg ${status === "Completed" ? "border border-outline-variant bg-surface-bright" : "bg-primary-container text-on-primary-container hover:bg-primary"}`} href={href}>{status === "Completed" ? t("Review") : status === "In progress" ? t("Resume") : rows ? t("Start") : t("Open")}<span className="sr-only">: <WordPressTitle html={lesson!.title} /></span></Link>}
          </li>;
        })}</ul>
      </section>;
    })}
  </div>;
}

const indicators = { completed: "✓", assigned: "○", planned: "•", rest: "—", empty: "–", unknown: "?" };
export function LearningWeek({ days, timeZone, available, t = createTranslator("en"), locale = "en" }: { days: WeekDay[]; timeZone?: string; available: boolean; t?: Translator; locale?: Locale }) {
  return <PaperCard className="dashboard-week min-w-0 !p-4">
    <h2 className="font-headline text-headline-sm">{t("Your Learning Week")}</h2>
    {days.length ? <>
      <p className="mt-1 break-words text-label-md text-on-surface-variant">{formatDate(locale, days[0].date)} — {formatDate(locale, days[6].date)}</p>
      <ol className="mt-4 grid grid-cols-7 gap-1" aria-label={t("Weekly learning calendar")}>{days.map(day => {
        const label = formatDate(locale, day.date, { weekday: "short" });
        const detail = day.completedCount !== undefined ? t("Completed: {completed} / {total}", { completed: day.completedCount, total: day.assignedCount ?? 0 })
          : day.assignedCount !== undefined ? t("{count} assigned; completion unavailable", { count: day.assignedCount })
          : day.plannedCount !== undefined ? t("Planned · up to {count} lessons", { count: day.plannedCount })
          : t(day.kind === "rest" ? "Rest day" : day.kind === "empty" ? "No assignments" : "No saved record");
        return <li key={day.date} aria-label={t(day.today ? "{weekday} {date}, today: {detail}" : "{weekday} {date}: {detail}", { weekday: label, date: formatDate(locale, day.date), detail })} title={detail}
        className={`min-w-0 rounded-default border px-0.5 py-2 text-center ${day.today ? "on-charcoal border-primary-container bg-inverse-surface text-inverse-on-surface" : day.kind === "completed" ? "border-primary-container bg-surface-container" : "border-outline-variant bg-surface-bright"}`}>
        <span className="block font-label text-label-sm">{label}</span><span className="mt-1 block font-mono text-label-md">{day.number}</span>
        <span aria-hidden="true" className={`my-1 block text-title-lg ${day.today ? "text-brand-orange" : "text-primary"}`}>{indicators[day.kind]}</span>
        <span aria-hidden="true" className="block font-mono font-medium text-[10px] leading-4">{day.kind === "completed" || day.kind === "assigned" ? `${day.completedCount ?? "?"}/${day.assignedCount ?? "?"}` : day.kind === "planned" ? t("Plan") : day.kind === "rest" ? t("Rest") : day.kind === "empty" ? t("None") : "—"}</span>
      </li>; })}</ol>
      <p className="mt-3 text-label-md leading-5 text-on-surface-variant">{t("✓ Completed · ○ Assigned · • Planned · — Rest")}<br />{t("? No record · – No assignments")}</p>
      <p className="mt-2 break-words text-label-md text-on-surface-variant">{timeZone}  {t("· Future days show a schedule, not assigned lessons.")}</p>
      {!available && <p role="alert" className="mt-2 text-body-md text-error">{t("Some saved days could not be loaded.")}</p>}
    </> : <p className="mt-3 text-body-md text-on-surface-variant">{t("Create a plan to set your study days.")}</p>}
  </PaperCard>;
}

export function ContinueLearning({ lesson, t = createTranslator("en") }: { t?: Translator; lesson: { courseTitle: string; moduleTitle: string; title: string; href: string } | null }) {
  if (!lesson) return null;
  return <section aria-labelledby="continue-heading" className="dashboard-continue on-charcoal charcoal-speckle min-w-0 rounded-lg border border-charcoal-soft bg-inverse-surface p-4 text-inverse-on-surface">
    <h2 id="continue-heading" className="font-headline text-headline-sm">{t("Continue Learning")}</h2>
    <p className="mt-2 text-label-md text-surface-dim break-words"><WordPressTitle html={lesson.courseTitle} /> · <WordPressTitle html={lesson.moduleTitle} /></p>
    <h3 className="mt-1 text-title-md break-words"><WordPressTitle html={lesson.title} /></h3>
    <Link href={lesson.href} className="mt-3 inline-flex min-h-11 items-center rounded-default bg-primary-container px-4 py-2 text-label-lg text-on-primary-container hover:bg-primary">{t("Resume Lesson")} <span aria-hidden="true" className="ml-2">→</span></Link>
  </section>;
}
