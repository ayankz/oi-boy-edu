import { localDay, type DailyPlan, type LearningPlan, type Completion } from "./plan";

export function weekDates(now: Date, timeZone: string) {
  const today = localDay(now, timeZone);
  const monday = new Date(`${today.date}T12:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - today.weekday + 1);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setUTCDate(day.getUTCDate() + index);
    return { date: day.toISOString().slice(0, 10), weekday: index + 1,
      label: day.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" }), number: day.getUTCDate() };
  });
}

export type WeekDay = ReturnType<typeof weekDates>[number] & {
  today: boolean;
  kind: "completed" | "assigned" | "planned" | "rest" | "empty" | "unknown";
  detail: string;
  // Structured presentation data lets the UI localize whole messages without
  // parsing the English compatibility summary. These are never persisted.
  assignedCount?: number;
  completedCount?: number;
  plannedCount?: number;
};
type ProgressRow = Completion & { completedAt: { toMillis(): number } | null };

// Read projection only. Never generates assignments, backfills days or stores completion.
export function learningWeek(plan: LearningPlan, days: (DailyPlan | null)[], progress: ProgressRow[] | null,
  now: Date, historyAvailable = true): WeekDay[] {
  const today = localDay(now, plan.timeZone).date;
  const completed = new Map(progress?.filter(row => row.status === "completed")
    .map(row => [`${row.courseId}/${row.moduleId}/${row.lessonId}`, row]));
  return weekDates(now, plan.timeZone).map(day => {
    const base = { ...day, today: day.date === today };
    const saved = day.date <= today ? days.find(saved => saved?.date === day.date) : null;
    if (saved) {
      const assignments = saved.courses.flatMap(course => course.lessons.map(lesson => ({ ...lesson, courseId: course.courseId })));
      if (!assignments.length) {
        const rest = saved.planRevision === plan.revision && !plan.courses.some(course => course.weekdays.includes(day.weekday));
        return { ...base, kind: rest ? "rest" : "empty", detail: rest ? "Rest day" : "No assignments" };
      }
      if (!progress) return { ...base, kind: "assigned", assignedCount: assignments.length, detail: `${assignments.length} assigned; completion unavailable` };
      const done = assignments.filter(lesson => {
        const row = completed.get(`${lesson.courseId}/${lesson.moduleId}/${lesson.lessonId}`);
        // Completing an overdue lesson later must not paint an earlier day as completed.
        return row?.completedAt && localDay(new Date(row.completedAt.toMillis()), saved.timeZone).date <= saved.date;
      }).length;
      return { ...base, kind: done === assignments.length ? "completed" : "assigned", assignedCount: assignments.length, completedCount: done, detail: `${done}/${assignments.length} completed` };
    }
    if (day.date < today || (base.today && !historyAvailable)) return { ...base, kind: "unknown", detail: "No saved record" };
    const capacity = plan.courses.filter(course => course.weekdays.includes(day.weekday))
      .reduce((sum, course) => sum + course.lessonsPerDay, 0);
    return capacity ? { ...base, kind: "planned", plannedCount: capacity, detail: `Planned · up to ${capacity} ${capacity === 1 ? "lesson" : "lessons"}` }
      : { ...base, kind: "rest", detail: "Rest day" };
  });
}
