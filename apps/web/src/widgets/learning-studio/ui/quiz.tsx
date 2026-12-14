"use client";

import { formatPercent, useLocale, useTranslations, type MessageKey } from "@/shared/i18n";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { expectedAnswers, isCorrect } from "@/entities/learning-content";
import type { Exercise } from "@/entities/learning-content";
import { ExerciseQuestion } from "./exercise-question";
import {
  StudioLayout,
  StudioSidebar,
  paper,
  primary,
  type StudioContext,
} from "./studio-layout";

const secondary =
  "min-h-11 rounded border border-on-surface bg-surface-bright px-4 py-2 text-label-lg hover:bg-surface-container disabled:text-outline disabled:opacity-70";
type Draft = { answer: string; order: number[] };

export function Quiz({
  exercises,
  context,
  submitAction,
  ...studio
}: StudioContext & {
  exercises: Exercise[];
  context: ReactNode;
  submitAction: (answers: string[]) => Promise<number>;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<MessageKey | "">("");
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const exercise = exercises[index];
  const draft = drafts[index] ?? { answer: "", order: [] };
  const allAnswered =
    exercises.length > 0 && exercises.every((_, i) => drafts[i]?.answer.trim());
  const finished = score !== null;

  function update(value: Partial<Draft>) {
    setDrafts((previous) => {
      const next = [...previous];
      next[index] = { ...(next[index] ?? { answer: "", order: [] }), ...value };
      return next;
    });
  }
  function navigate(next: number) {
    setIndex(next);
    setError("");
    requestAnimationFrame(() =>
      document.querySelector<HTMLHeadingElement>("main h1")?.focus(),
    );
  }
  async function submit() {
    if (!allAnswered || submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      setScore(await submitAction(exercises.map((_, i) => drafts[i].answer)));
      requestAnimationFrame(() => heading.current?.focus());
    } catch {
      setError(
        "Could not save your quiz. Your answers are ready to submit again.",
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  function restart() {
    setIndex(0);
    setDrafts([]);
    setScore(null);
    setError("");
  }
  return (
    <StudioLayout
      {...studio}
      quiz
      fullWidth={finished || !exercises.length}
      current={exercises.length ? (finished ? exercises.length : index + 1) : 0}
      total={exercises.length}
      overview={
        finished || !exercises.length ? null : (
          <StudioSidebar label={t("Quiz Overview")} desktopOnly>
            <h2 className="font-headline text-headline-md">
              {t("Quiz · {count} questions", { count: exercises.length })}
            </h2>
            <p className="text-body-md text-on-surface-variant">
              {t("No hints. Review your answers and score after submission.")}</p>
            <nav aria-label={t("Quiz questions")} className="grid grid-cols-5 gap-2">
              {exercises.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={saving}
                  aria-current={index === i ? "step" : undefined}
                  aria-label={t(drafts[i]?.answer.trim() ? "Question {number}, answered" : "Question {number}, unanswered", { number: i + 1 })}
                  onClick={() => navigate(i)}
                  className={`min-h-11 rounded border font-mono text-label-md ${index === i ? "border-primary-container bg-primary-container text-on-primary-container" : drafts[i]?.answer.trim() ? "border-primary-container bg-surface-container text-primary" : "border-outline-variant bg-surface-container-low"}`}
                >
                  {String(i + 1).padStart(2, "0")}
                </button>
              ))}
            </nav>
            <p className="rounded border border-outline-variant bg-surface-container-low p-3 font-mono font-medium text-body-md">
              {t("Pass target: {target} ({required} / {total})", { target: formatPercent(locale, 0.8), required: Math.ceil(exercises.length * 0.8), total: exercises.length })}
            </p>
          </StudioSidebar>
        )
      }
    >
      {!exercises.length ? (
        <div className={paper}>
          <h1 className="font-headline text-headline-md">{t("Quiz")}</h1>
          <p>{t("No quiz questions are available for this lesson.")}</p>
        </div>
      ) : finished ? (
        <>
          <article className="charcoal-speckle grid items-center gap-6 rounded-lg border border-charcoal-soft bg-inverse-surface p-4 text-inverse-on-surface lg:grid-cols-[2fr_1fr] lg:p-8">
            <div>
              <p className="mb-3 text-label-md text-brand-orange">
                {t("Quiz Completed •")} {context}
              </p>
              <h1
                ref={heading}
                tabIndex={-1}
                className="font-mono font-semibold text-display-lg-mobile lg:text-display-lg"
              >
                {formatPercent(locale, score / 100)}
              </h1>
              <p role="status" className="my-4">
                {t("Quiz submitted. Attempt score: {score}.", { score: formatPercent(locale, score / 100) })}{" "}
                {score >= 80
                  ? t("You passed!")
                  : t("Pass target: {target}. Try again when you’re ready.", { target: formatPercent(locale, 0.8) })}
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" className={primary} onClick={restart}>
                  {t("Restart quiz")}</button>
                <Link
                  className="inline-flex min-h-11 items-center rounded border border-outline px-4 py-2 text-label-lg"
                  href={studio.lessonHref}
                >
                  {t("Back to Lesson")}</Link>
              </div>
            </div>
            <Image
              src="/studio-trophy.jpg"
              alt={t("Spray can trophy")}
              width={1024}
              height={1024}
              className="h-48 w-full rounded-lg object-cover"
            />
          </article>
          <section className={paper} aria-label={t("Answer review")}>
            <h2 className="mb-4 font-headline text-headline-md">
              {t("Answer Review")}</h2>
            <ol className="space-y-4">
              {exercises.map((item, i) => (
                <li
                  key={item.id}
                  className="rounded border border-outline-variant bg-surface-container-low p-4"
                >
                  <p className="mb-2 font-mono text-label-md">
                    {t("Question {number} / {total}", { number: i + 1, total: exercises.length })}
                  </p>
                  <p className="text-title-md font-semibold">{item.question}</p>
                  <p
                    className={
                      isCorrect(item, drafts[i].answer)
                        ? "text-primary"
                        : "text-error"
                    }
                  >
                    {t("Your answer: {answer} ({result})", { answer: drafts[i].answer, result: t(isCorrect(item, drafts[i].answer) ? "correct" : "incorrect") })}
                  </p>
                  <p>{t("Accepted answers: {answers}", { answers: expectedAnswers(item).join(" / ") })}</p>
                  <p>{item.explanation}</p>
                </li>
              ))}
            </ol>
          </section>
        </>
      ) : (
        <>
          <ExerciseQuestion
            key={index}
            exercise={exercise}
            context={context}
            last={index === exercises.length - 1}
            advance={() => {
              if (index < exercises.length - 1) navigate(index + 1);
              else void submit();
            }}
            quiz={{
              ...draft,
              setAnswer: (answer) => update({ answer }),
              setOrder: (order) => update({ order }),
              disabled: saving,
              footer: (
                <div className="grid grid-cols-2 gap-3 rounded-lg border border-outline-variant bg-surface-bright p-4 lg:flex lg:flex-wrap lg:justify-between">
                  <button
                    type="button"
                    className={secondary}
                    disabled={saving || index === 0}
                    onClick={() => navigate(index - 1)}
                  >
                    {t("Previous")}</button>
                  {index < exercises.length - 1 && (
                    <button
                      type="submit"
                      className={primary}
                      disabled={saving || !draft.answer.trim()}
                    >
                      {t("Next question")}</button>
                  )}
                  <button
                    type="button"
                    className={
                      index === exercises.length - 1
                        ? primary
                        : secondary + " col-span-2"
                    }
                    disabled={saving || !allAnswered}
                    onClick={() => void submit()}
                  >
                    {saving ? t("Saving…") : t("Submit quiz")}
                  </button>
                </div>
              ),
            }}
          />
          <p className="rounded-lg border border-outline-variant bg-surface-container-low p-3 text-center text-body-md lg:hidden">
            {t("{count} questions • No hints • Results after submission", { count: exercises.length })}
          </p>
          {error && (
            <p role="alert" className={paper + " border-error text-error"}>
              {t(error)}
            </p>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={restart}
            className="min-h-11 justify-self-start text-label-lg underline"
          >
            {t("Restart quiz")}</button>
        </>
      )}
    </StudioLayout>
  );
}
