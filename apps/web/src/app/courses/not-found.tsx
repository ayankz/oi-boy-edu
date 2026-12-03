import Link from "next/link";

export default function CourseContentNotFound() {
  return (
    <>
      <h1 className="text-xl font-semibold">Course content not found</h1>
      <Link className="underline" href="/courses">Back to courses</Link>
    </>
  );
}
