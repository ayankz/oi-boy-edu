"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { expectedAnswers, isCorrect } from "../../lib/exercise-engine";
import type { Exercise } from "@/lib/schemas/exercise.schema";
import { ExerciseQuestion } from "./exercise-question";
import {
  StudioLayout,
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
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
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
        finished || !exercises.length ? (
          <></>
        ) : (
          <aside
            aria-label="Quiz Overview"
            className={paper + " hidden space-y-4 lg:block"}
          >
            <h2 className="font-headline text-headline-md">
              {exercises.length}-Question Quiz
            </h2>
            <p className="text-body-md text-on-surface-variant">
              No hints. Review your answers and score after submission.
            </p>
            <nav aria-label="Quiz questions" className="grid grid-cols-5 gap-2">
              {exercises.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={saving}
                  aria-current={index === i ? "step" : undefined}
                  aria-label={`Question ${i + 1}${drafts[i]?.answer.trim() ? ", answered" : ", unanswered"}`}
                  onClick={() => navigate(i)}
                  className={`min-h-11 rounded border font-mono text-label-md ${index === i ? "border-primary-container bg-primary-container text-on-primary-container" : drafts[i]?.answer.trim() ? "border-primary-container bg-surface-container text-primary" : "border-outline-variant bg-surface-container-low"}`}
                >
                  {String(i + 1).padStart(2, "0")}
                </button>
              ))}
            </nav>
            <p className="rounded border border-outline-variant bg-surface-container-low p-3 text-body-md">
              Pass Target: 80% ({Math.ceil(exercises.length * 0.8)} /{" "}
              {exercises.length})
            </p>
          </aside>
        )
      }
    >
      {!exercises.length ? (
        <div className={paper}>
          <h1 className="font-headline text-headline-md">Quiz</h1>
          <p>No quiz questions are available for this lesson.</p>
        </div>
      ) : finished ? (
        <>
          <article className="charcoal-speckle grid items-center gap-6 rounded-lg border border-charcoal-soft bg-inverse-surface p-4 text-inverse-on-surface lg:grid-cols-[2fr_1fr] lg:p-8">
            <div>
              <p className="mb-3 text-label-md text-brand-orange">
                Quiz Completed • {context}
              </p>
              <h1
                ref={heading}
                tabIndex={-1}
                className="font-headline text-display-lg-mobile lg:text-display-lg"
              >
                {Number(score.toFixed(2))}%
              </h1>
              <p role="status" className="my-4">
                Quiz submitted. Attempt score: {Number(score.toFixed(2))}%.{" "}
                {score >= 80
                  ? "You passed!"
                  : "Pass target: 80%. Try again when you’re ready."}
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="button" className={primary} onClick={restart}>
                  Restart quiz
                </button>
                <Link
                  className="inline-flex min-h-11 items-center rounded border border-outline px-4 py-2 text-label-lg"
                  href={studio.lessonHref}
                >
                  Back to Lesson
                </Link>
              </div>
            </div>
            <Image
              src="/studio-trophy.jpg"
              alt="Spray can trophy"
              width={1024}
              height={1024}
              className="h-48 w-full rounded-lg object-cover"
            />
          </article>
          <section className={paper} aria-label="Answer review">
            <h2 className="mb-4 font-headline text-headline-md">
              Answer Review
            </h2>
            <ol className="space-y-4">
              {exercises.map((item, i) => (
                <li
                  key={item.id}
                  className="rounded border border-outline-variant bg-surface-container-low p-4"
                >
                  <p className="mb-2 font-mono text-label-md">
                    Question {i + 1} / {exercises.length}
                  </p>
                  <p className="text-title-md">{item.question}</p>
                  <p
                    className={
                      isCorrect(item, drafts[i].answer)
                        ? "text-primary"
                        : "text-error"
                    }
                  >
                    Your answer: {drafts[i].answer} (
                    {isCorrect(item, drafts[i].answer)
                      ? "correct"
                      : "incorrect"}
                    )
                  </p>
                  <p>Accepted answers: {expectedAnswers(item).join(" / ")}</p>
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
                    Previous
                  </button>
                  {index < exercises.length - 1 && (
                    <button
                      type="submit"
                      className={primary}
                      disabled={saving || !draft.answer.trim()}
                    >
                      Next question
                    </button>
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
                    {saving ? "Saving…" : "Submit quiz"}
                  </button>
                </div>
              ),
            }}
          />
          <p className="rounded-lg border border-outline-variant bg-surface-container-low p-3 text-center text-body-md lg:hidden">
            {exercises.length} questions • No hints • Results after submission
          </p>
          {error && (
            <p role="alert" className={paper + " border-error text-error"}>
              {error}
            </p>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={restart}
            className="min-h-11 justify-self-start text-label-lg underline"
          >
            Restart quiz
          </button>
        </>
      )}
    </StudioLayout>
  );
}
