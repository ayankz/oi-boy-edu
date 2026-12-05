import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import "./quiz-symbols.css";

export type StudioContext = {
  lessonHref: string;
  course: ReactNode;
  user: string;
};
export const paper =
  "rounded-lg border border-outline-variant bg-surface-bright p-4 lg:p-6";
export const primary =
  "min-h-11 rounded bg-primary-container px-5 py-2 text-label-lg text-on-primary-container hover:bg-primary disabled:bg-surface-dim disabled:text-outline disabled:opacity-70";

export function StudioLayout({
  lessonHref,
  course,
  user,
  current,
  total,
  children,
  overview,
  quiz = false,
  fullWidth = false,
}: StudioContext & {
  current: number;
  total: number;
  children: ReactNode;
  overview?: ReactNode;
  quiz?: boolean;
  fullWidth?: boolean;
}) {
  return (
    <div className="paper-speckle min-h-screen bg-background">
      <header className="charcoal-speckle sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-inverse-surface px-4 py-3 text-inverse-on-surface lg:static lg:flex-nowrap lg:gap-6 lg:px-8 lg:py-4">
        <div className="flex items-center gap-4">
          <Link
            aria-label="Back to Lesson"
            className={
              quiz
                ? "flex size-11 shrink-0 items-center justify-center rounded-full border border-outline bg-charcoal-soft hover:border-brand-orange"
                : "flex min-h-11 min-w-11 items-center justify-center gap-2 rounded bg-charcoal-soft px-3 text-label-md hover:bg-primary-container"
            }
            href={lessonHref}
          >
            {quiz ? (
              <span aria-hidden="true" className="quiz-symbol text-title-md">
                close
              </span>
            ) : (
              <>
                ← <span className="hidden lg:inline">Back to Lesson</span>
              </>
            )}
          </Link>
          <span
            className={
              quiz
                ? "hidden"
                : "hidden items-center gap-2 font-headline text-headline-sm lg:flex"
            }
          >
            <svg width="24" height="16" viewBox="0 0 34 22" aria-hidden="true">
              <path
                d="M3 18L6 5L14 12L18 3L23 12L30 6L28 19H3Z"
                fill="none"
                stroke="#E27122"
                strokeWidth="2.5"
              />
            </svg>
            {course}
          </span>
        </div>
        <div
          className={
            quiz
              ? "contents lg:flex lg:w-full lg:items-center lg:gap-3"
              : "contents lg:flex lg:w-full lg:max-w-sm lg:items-center lg:gap-3"
          }
        >
          <span className="order-2 shrink-0 font-mono text-label-md lg:order-none">
            {String(current).padStart(2, "0")} /{" "}
            {String(total).padStart(2, "0")}
          </span>
          <div
            role="progressbar"
            aria-label={quiz ? "Quiz progress" : "Practice progress"}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={current}
            className="order-3 flex w-full gap-0.5 lg:order-none"
          >
            {Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 min-w-0 flex-1 rounded-full lg:h-2.5 ${i < current ? "bg-brand-orange" : "bg-charcoal-soft"}`}
              />
            ))}
          </div>
        </div>
        {!quiz && (
          <span
            title={user}
            className="hidden size-9 items-center justify-center rounded-full border border-brand-orange lg:flex"
          >
            {user.slice(0, 1).toUpperCase()}
          </span>
        )}
      </header>
      <main
        className={
          fullWidth
            ? "mx-auto grid max-w-[1000px] gap-8 p-4 md:p-6 lg:p-8"
            : "mx-auto grid max-w-workspace items-start gap-8 p-4 md:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:p-8"
        }
      >
        <section className="grid min-w-0 gap-4 lg:gap-6">{children}</section>
        {overview ?? (
          <aside
            aria-label="Studio Guide"
            className={paper + " hidden space-y-3 lg:block"}
          >
            <Image
              src="/studio-trophy.jpg"
              width={1024}
              height={1024}
              alt="Spray can trophy"
              className="h-48 w-full rounded-lg border border-outline-variant object-cover"
            />
            <h2 className="font-headline text-headline-md">Practice vs Quiz</h2>
            {[
              ["Practice Mode", "Check each answer and read its explanation."],
              ["Quiz Mode", "Review your answers and score after submission."],
            ].map(([title, body]) => (
              <div
                className="rounded border border-outline-variant bg-surface-container-low p-3 text-body-md"
                key={title}
              >
                <strong className="text-label-md">{title}</strong>
                <p>{body}</p>
              </div>
            ))}
          </aside>
        )}
      </main>
    </div>
  );
}
