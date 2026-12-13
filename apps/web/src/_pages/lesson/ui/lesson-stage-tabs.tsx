import Link from "next/link";

export function LessonStageTabs({
  practiceHref,
  quizHref,
}: {
  practiceHref: string;
  quizHref: string;
}) {
  const stages = [
    { label: "Explanation", href: null },
    { label: "Practice", href: practiceHref },
    { label: "Quiz", href: quizHref },
  ];

  return (
    <nav
      aria-label="Lesson stages"
      className="mb-4 grid grid-cols-3 gap-2 border-b border-outline-variant pb-3 sm:flex"
    >
      {stages.map(({ label, href }) => {
        const className =
          "flex h-11 items-center justify-center rounded px-2 py-2 text-center text-label-md sm:px-4 sm:text-label-lg " +
          (href
            ? "border border-outline-variant bg-surface-container-low"
            : "bg-inverse-surface text-inverse-on-surface");

        return href ? (
          <Link key={label} href={href} className={className}>
            {label}
          </Link>
        ) : (
          <span key={label} aria-current="step" className={className}>
            {label}
          </span>
        );
      })}
    </nav>
  );
}
