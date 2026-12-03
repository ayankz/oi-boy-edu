import Link from "next/link";
import { ApplicationShell } from "../components/application-shell";
import { requirePageSession } from "@/lib/firebase/session";

import { getUserProgress } from "@/lib/firebase/lesson-progress";
import { getCourses, getModules, getLessons } from "@/lib/wordpress/client";
import { courseOutline, indexProgress } from "../lib/course-progress";
import { WordPressTitle } from "./courses/wordpress-content";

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
      resume: next && `${href}/${encodeURIComponent(next.module.slug)}/${encodeURIComponent(next.lesson.slug)}`,
    }];
  });
}

export const runtime = "nodejs";

export default async function Home() {
  const session = await requirePageSession();
  const started = await startedCourses().catch(() => null);
  return (
    <ApplicationShell section="Dashboard" userLabel={session.name || session.email || "Account"}>
      <h1 className="text-5xl font-bold">Oi-Boy</h1>
      <Link className="underline" href="/courses">Browse courses</Link>
      <section aria-label="Started courses">
        <h2 className="font-semibold">Started courses</h2>
        {started === null ? <p>Progress unavailable. Refresh to retry.</p> :
          started.length === 0 ? <p>You haven’t started any courses yet.</p> :
          <ul>{started.map(({ course, href, total, completed, resume }) => (
            <li key={course.id}>
              <Link className="underline" href={href}><WordPressTitle html={course.title} /></Link>
              {` — ${completed} of ${total} lessons completed`}
              {resume && <> · <Link className="underline" href={resume}>Continue learning</Link></>}
            </li>
          ))}</ul>}
      </section>
    </ApplicationShell>
  );
}
