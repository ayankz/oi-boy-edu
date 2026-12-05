"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import {
  expectedAnswers,
  isCorrect,
  scoreExercises,
} from "../../lib/exercise-engine";
import type { Exercise } from "@/lib/schemas/exercise.schema";
import {
  StudioLayout,
  paper,
  primary,
  type StudioContext,
} from "./studio-layout";

const labels = {
  single_choice: "Single Choice",
  fill_in_the_blank: "Fill in the Blank",
  word_ordering: "Word Ordering",
  error_correction: "Error Correction",
  sentence_transformation: "Sentence Transformation",
};

export function Practice({
  exercises,
  context,
  completeAction,
  ...studio
}: StudioContext & {
  exercises: Exercise[];
  context: ReactNode;
  completeAction?: () => Promise<void>;
}) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const exercise = exercises[answers.length];
  async function complete() {
    if (!completeAction || saving) return;
    setSaving(true);
    setError("");
    try {
      await completeAction();
    } catch {
      setError("Could not save completion. Please try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <StudioLayout
      {...studio}
      current={Math.min(answers.length + 1, exercises.length)}
      total={exercises.length}
      modes={
        <>
          <span
            aria-current="page"
            className="rounded bg-primary-container px-3 py-2"
          >
            Practice
          </span>
          <Link
            href={studio.lessonHref + "?stage=quiz"}
            className="inline-flex min-h-11 items-center px-3"
          >
            Quiz
          </Link>
        </>
      }
    >
      {exercise ? (
        <Question
          key={exercise.id + "-" + answers.length}
          exercise={exercise}
          context={context}
          last={answers.length + 1 === exercises.length}
          advance={(answer) => setAnswers([...answers, answer])}
          restart={() => setAnswers([])}
        />
      ) : (
        <div className={paper}>
          <h1 className="font-headline text-headline-md">
            {exercises.length ? "Practice complete" : "Practice"}
          </h1>
          <p role="status">
            {exercises.length
              ? `Score: ${scoreExercises(exercises, answers)} / ${exercises.length}`
              : "No practice questions are available for this lesson."}
          </p>
          {!!exercises.length && (
            <button className={primary} onClick={() => setAnswers([])}>
              Restart practice
            </button>
          )}
        </div>
      )}
      {completeAction && (
        <button
          className="min-h-11 justify-self-start underline"
          disabled={saving}
          onClick={complete}
        >
          {saving ? "Saving…" : "Mark lesson complete"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </StudioLayout>
  );
}

function Question({
  exercise,
  context,
  last,
  advance,
  restart,
}: {
  exercise: Exercise;
  context: ReactNode;
  last: boolean;
  advance: (answer: string) => void;
  restart: () => void;
}) {
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [order, setOrder] = useState<number[]>([]);
  const correctionInput = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const correct = checked && isCorrect(exercise, answer);
  function reset() {
    setChecked(false);
    setAnswer("");
    setOrder([]);
    setSelected(null);
  }
  function place(indices: number[]) {
    if (exercise.type !== "word_ordering") return;
    setOrder(indices);
    setAnswer(indices.map((i) => exercise.words[i]).join(" "));
  }
  const blank = exercise.question.match(/_{2,}/);
  const inline = exercise.type === "fill_in_the_blank" && blank;
  const input = (
    <input
      ref={correctionInput}
      aria-label="Your answer"
      value={answer}
      disabled={checked}
      onChange={(e) => setAnswer(e.target.value)}
      className={
        inline
          ? "mx-1 w-28 max-w-full rounded-t border-b-4 bg-charcoal-soft px-2 text-center " +
            (checked && !correct ? "border-error" : "border-brand-orange")
          : "mt-2 block min-h-11 w-full rounded border border-outline bg-surface-bright px-3 text-body-lg"
      }
    />
  );
  return (
    <form
      className="grid gap-4 lg:gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!answer.trim()) return;
        if (checked) advance(answer);
        else setChecked(true);
      }}
    >
      <article className="charcoal-speckle relative overflow-hidden rounded-lg border border-charcoal-soft bg-inverse-surface p-4 text-inverse-on-surface lg:p-8">
        <svg
          className="pointer-events-none absolute right-0 bottom-0 hidden h-10 w-36 lg:block"
          viewBox="0 0 180 48"
          aria-hidden="true"
        >
          <path
            d="M20 48L42 28L68 38L96 18L128 32L155 12L180 24V48Z"
            fill="#E27122"
          />
          <path
            d="M0 48L28 34L54 42L84 26L114 40L148 22L180 34V48Z"
            fill="#F4EFEA"
          />
        </svg>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-label-md">
          <span className="rounded bg-primary-container px-3 py-1">
            {labels[exercise.type]}
          </span>
          <span className="hidden lg:inline">{context}</span>
          <span className="ml-auto text-brand-orange lg:rounded lg:border lg:px-3 lg:py-1">
            Practice • Explanations ON
          </span>
        </div>
        <h1 className="relative mb-2 font-headline text-headline-sm text-brand-orange lg:text-headline-md">
          {exercise.instruction}
        </h1>
        <div className="relative font-headline text-headline-md lg:text-headline-lg">
          {inline ? (
            <>
              {exercise.question.slice(0, blank.index)}
              {input}
              {exercise.question.slice(blank.index! + blank[0].length)}
            </>
          ) : exercise.type === "single_choice" && blank ? (
            <>
              {exercise.question.slice(0, blank.index)}
              <span className="inline-block min-w-14 border-b-4 border-brand-orange text-center text-brand-orange">
                {answer || " "}
              </span>
              {exercise.question.slice(blank.index! + blank[0].length)}
            </>
          ) : exercise.type === "error_correction" ? (
            exercise.question.split(/\s+/).map((word, i) => (
              <button
                type="button"
                key={i}
                disabled={checked}
                aria-pressed={selected === i}
                className="m-1 min-h-11 rounded border border-outline bg-charcoal-soft px-3 aria-pressed:border-brand-orange"
                onClick={() => {
                  setSelected(i);
                  if (!answer) setAnswer(exercise.question);
                  const offset =
                    [...exercise.question.matchAll(/\S+/g)][i]?.index ?? 0;
                  requestAnimationFrame(() => {
                    correctionInput.current?.focus();
                    if (!answer || answer === exercise.question)
                      correctionInput.current?.setSelectionRange(
                        offset,
                        offset + word.length,
                      );
                  });
                }}
              >
                {word}
              </button>
            ))
          ) : (
            exercise.question
          )}
        </div>
        {exercise.type === "word_ordering" && (
          <div
            aria-label="Answer tray"
            className="relative mt-4 flex min-h-16 flex-wrap items-center gap-2 rounded border border-dashed border-outline p-3"
          >
            {order.map((i) => (
              <button
                type="button"
                disabled={checked}
                key={i}
                className={primary}
                onClick={() => place(order.filter((j) => j !== i))}
              >
                {exercise.words[i]}
              </button>
            ))}
          </div>
        )}
      </article>
      {exercise.type === "single_choice" ? (
        <fieldset
          className="grid grid-cols-2 gap-2.5 lg:gap-4"
          disabled={checked}
        >
          <legend className="sr-only">Answer choices</legend>
          {exercise.options.map((option, i) => {
            const active = answer === option;
            return (
              <label
                key={option}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-3 focus-within:outline-2 lg:p-4 ${active ? (checked && !correct ? "border-error bg-surface-container-low text-error" : "border-primary-container bg-surface-container") : "border-outline-variant bg-surface-bright hover:border-on-surface"}`}
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="answer"
                  checked={active}
                  onChange={() => setAnswer(option)}
                />
                <span
                  aria-hidden="true"
                  className={`grid size-8 shrink-0 place-items-center rounded font-headline lg:size-9 ${active ? (checked && !correct ? "bg-error text-on-error" : "bg-primary-container text-on-primary-container") : "bg-surface-container"}`}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="min-w-0 wrap-anywhere text-title-md lg:text-title-lg">
                  {option}
                </span>
                <span aria-hidden="true" className="ml-auto hidden lg:inline">
                  {active ? (checked && !correct ? "⊗" : "◉") : "○"}
                </span>
              </label>
            );
          })}
        </fieldset>
      ) : exercise.type === "word_ordering" ? (
        <fieldset disabled={checked} className={paper}>
          <legend className="sr-only">Word bank</legend>
          <h2 className="mb-2 font-headline text-headline-sm">Word Bank</h2>
          {exercise.words.map((word, i) => (
            <button
              type="button"
              key={i}
              disabled={order.includes(i)}
              className="m-1 min-h-11 rounded border bg-surface-container-low px-3 disabled:bg-surface-dim disabled:text-outline disabled:line-through"
              onClick={() => place([...order, i])}
            >
              {word}
            </button>
          ))}
        </fieldset>
      ) : (
        !inline && (
          <label className={paper + " font-headline text-headline-sm"}>
            {exercise.type === "error_correction"
              ? "Corrected sentence"
              : exercise.type === "sentence_transformation"
                ? "Your transformation"
                : "Your answer"}
            {input}
          </label>
        )
      )}
      {exercise.hint && (
        <details className={paper}>
          <summary className="cursor-pointer font-semibold">Hint</summary>
          <p>{exercise.hint}</p>
        </details>
      )}
      {checked && (
        <section
          className={
            paper + " border-2 " + (correct ? "border-primary" : "border-error")
          }
        >
          <h2
            className={
              "font-headline text-headline-sm " +
              (correct ? "text-primary" : "text-error")
            }
          >
            {correct ? "Correct!" : "Not quite! Here is why:"}
          </h2>
          <p role="status" className="my-3">
            {exercise.explanation}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-outline-variant bg-surface-container-low p-3">
            Correct pattern: {expectedAnswers(exercise).join(" / ")}
            <button type="button" className={primary} onClick={reset}>
              Try Again
            </button>
          </div>
        </section>
      )}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className="min-h-11 underline"
          onClick={() => {
            reset();
            restart();
          }}
        >
          Restart practice
        </button>
        <button className={primary} type="submit" disabled={!answer.trim()}>
          {checked
            ? last
              ? "Finish practice"
              : "Next question"
            : "Check answer"}
        </button>
      </div>
    </form>
  );
}
