"use client";

import { useTranslations } from "@/shared/i18n";

import Link from "next/link";
import { type ReactNode } from "react";
import { LessonStageTabs } from "./lesson-stage-tabs";

export function LessonWorkspace({
  title,
  videoId,
  practiceHref,
  quizHref,
}: {
  title: ReactNode;
  videoId?: string | null;
  practiceHref: string;
  quizHref: string;
}) {
  const t = useTranslations();
  return (
    <section
      aria-label={t("Lesson workspace")}
      className="rounded-lg border border-outline-variant bg-surface-bright p-4 md:p-6"
    >
      <header className="mb-4">
        <p className="text-label-md text-primary">{t("Current Lesson")}</p>
        <h1 className="font-headline text-headline-md">{title}</h1>
      </header>
      <LessonStageTabs practiceHref={practiceHref} quizHref={quizHref} />
      <div className="space-y-4">
        {videoId ? (
          <iframe
            className="aspect-video w-full rounded-lg border border-on-surface bg-inverse-surface"
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title={t("Lesson video")}
            loading="lazy"
            allowFullScreen
          />
        ) : (
          <div className="flex aspect-video items-center justify-center rounded-lg border border-outline-variant bg-surface-container-low p-6 text-center text-on-surface-variant">
            {t("No lesson video is available yet.")}</div>
        )}
        <Link
          href={practiceHref}
          className="inline-flex min-h-11 items-center rounded bg-primary-container px-5 py-2.5 text-label-lg text-on-primary-container hover:bg-primary"
        >
          {t("Continue to Practice →")}</Link>
      </div>
    </section>
  );
}
