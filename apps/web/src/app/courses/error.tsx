"use client";

import Link from "next/link";

export default function CoursesError({ retry }: { retry: () => void }) {
  return (
    <>
      <h1 className="text-xl font-semibold">Course content unavailable</h1>
      <p role="alert">Something went wrong while loading this page.</p>
      <button className="underline" type="button" onClick={retry}>Try again</button>
      <p><Link className="underline" href="/">Back to home</Link></p>
    </>
  );
}
