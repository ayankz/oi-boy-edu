import Link from "next/link";
import { requirePageSession } from "@/lib/firebase/session";
import { getCourses } from "@/lib/wordpress/client";
import { WordPressTitle } from "./wordpress-content";

export default async function CoursesPage() {
  await requirePageSession();
  const courses = await getCourses();

  return (
    <>
      <nav aria-label="Breadcrumb"><Link className="underline" href="/">Home</Link></nav>
      <h1 className="text-xl font-semibold">Courses</h1>
      {courses.length === 0 ? <p>No courses are published yet.</p> : (
        <ul className="list-disc pl-6">
          {courses.map((course) => (
            <li key={course.id}>
              <Link className="underline" href={`/courses/${encodeURIComponent(course.slug)}`}>
                <WordPressTitle html={course.title} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
