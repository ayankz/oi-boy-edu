"use client";

import { useTranslations } from "@/shared/i18n";

import { useRef, useState, type ReactNode } from "react";
import { expectedAnswers, isCorrect } from "@/entities/learning-content";
import type { Exercise } from "@/entities/learning-content";
import { StudioSidebar, StudioWorkspace, paper, primary } from "./studio-layout";

export function ExerciseQuestion({
  exercise,
  context,
  last,
  advance,
  quiz,
}: {
  exercise: Exercise;
  context: ReactNode;
  last: boolean;
  advance: (answer: string) => void;
  quiz?: {
    answer: string;
    setAnswer: (answer: string) => void;
    order: number[];
    setOrder: (order: number[]) => void;
    disabled: boolean;
    footer: ReactNode;
  };
}) {
  const t = useTranslations();
  const labels = {
    single_choice: t("Single Choice"),
    fill_in_the_blank: t("Fill in the Blank"),
    word_ordering: t("Word Ordering"),
    error_correction: t("Error Correction"),
    sentence_transformation: t("Sentence Transformation"),
  };

  const fallbackHints: Record<Exercise["type"], string> = {
    single_choice:
      t("Try each choice in the question. Which one fits both the grammar and the meaning?"),
    fill_in_the_blank:
      t("Read the words around the blank. What kind of word is missing?"),
    word_ordering:
      t("Find words that belong together. Use capital letters and punctuation as clues."),
    error_correction:
      t("Read the sentence aloud. Check for missing words, word order, and whether the verb matches the subject."),
    sentence_transformation:
      t("Find the change the instruction asks for. Which parts of the original sentence can you keep?"),
  };

  const [practiceAnswer, setPracticeAnswer] = useState("");
  const answer = quiz?.answer ?? practiceAnswer;
  const setAnswer = quiz?.setAnswer ?? setPracticeAnswer;
  const [checked, setChecked] = useState(false);
  const [practiceOrder, setPracticeOrder] = useState<number[]>([]);
  const order = quiz?.order ?? practiceOrder;
  const setOrder = quiz?.setOrder ?? setPracticeOrder;
  const disabled = checked || !!quiz?.disabled;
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
      aria-label={t("Your answer")}
      value={answer}
      disabled={disabled}
      onChange={(e) => setAnswer(e.target.value)}
      className={
        inline
          ? "mx-1 w-28 max-w-full rounded-t border-b-4 bg-charcoal-soft px-2 text-center " +
            (checked && !correct ? "border-error" : "border-brand-orange")
          : "mt-2 block min-h-11 w-full rounded border border-outline bg-surface-bright px-3 text-body-lg"
      }
    />
  );
  const content = (
    <>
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
          <span
            className={
              quiz
                ? "ml-auto font-label text-label-sm text-surface-dim lg:rounded lg:border lg:border-outline lg:px-3 lg:py-1"
                : "ml-auto text-brand-orange lg:rounded lg:border lg:px-3 lg:py-1"
            }
          >
            {quiz ? t("No Hints • Results at End") : t("Practice • Explanations ON")}
          </span>
        </div>
        <h1
          tabIndex={quiz ? -1 : undefined}
          className="relative mb-2 text-exercise-instruction-mobile text-brand-orange lg:text-exercise-instruction"
        >
          {exercise.instruction}
        </h1>
        <div
          className="relative wrap-anywhere text-exercise-question-mobile text-inverse-on-surface lg:text-exercise-question"
        >
          {inline ? (
            <>
              {exercise.question.slice(0, blank.index)}
              {input}
              {exercise.question.slice(blank.index! + blank[0].length)}
            </>
          ) : !quiz && exercise.type === "single_choice" && blank ? (
            <>
              {exercise.question.slice(0, blank.index)}
              <span className="inline-block min-w-14 border-b-4 border-brand-orange text-center">
                {answer || " "}
              </span>
              {exercise.question.slice(blank.index! + blank[0].length)}
            </>
          ) : exercise.type === "error_correction" ? (
            exercise.question.split(/\s+/).map((word, i) => (
              <button
                type="button"
                key={i}
                disabled={disabled}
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
            aria-label={t("Answer tray")}
            className="relative mt-4 flex min-h-16 flex-wrap items-center gap-2 rounded border border-dashed border-outline p-3"
          >
            {order.map((i) => (
              <button
                type="button"
                disabled={disabled}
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
          className={
            quiz
              ? "grid gap-2.5 lg:grid-cols-2 lg:gap-4"
              : "grid grid-cols-2 gap-2.5 lg:gap-4"
          }
          disabled={disabled}
        >
          <legend className="sr-only">{t("Answer choices")}</legend>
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
                  className={`grid size-8 shrink-0 place-items-center rounded font-semibold lg:size-9 ${active ? (checked && !correct ? "bg-error text-on-error" : "bg-primary-container text-on-primary-container") : "bg-surface-container"}`}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span
                  className={
                    "min-w-0 wrap-anywhere text-title-md font-semibold lg:text-title-lg" +
                    (quiz && active ? " text-primary" : "")
                  }
                >
                  {option}
                </span>
                <span
                  aria-hidden="true"
                  className={quiz ? "ml-auto" : "ml-auto hidden lg:inline"}
                >
                  {quiz ? (
                    <span
                      className={
                        "quiz-symbol text-title-lg " +
                        (active ? "text-primary" : "text-outline")
                      }
                    >
                      {active ? "check_circle" : "radio_button_unchecked"}
                    </span>
                  ) : active ? (
                    checked && !correct ? (
                      "⊗"
                    ) : (
                      "◉"
                    )
                  ) : (
                    "○"
                  )}
                </span>
              </label>
            );
          })}
        </fieldset>
      ) : exercise.type === "word_ordering" ? (
        <fieldset disabled={disabled} className={paper}>
          <legend className="sr-only">{t("Word bank")}</legend>
          <h2 className="mb-2 text-exercise-instruction-mobile lg:text-exercise-instruction">{t("Word Bank")}</h2>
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
          <label className={paper + " text-exercise-instruction-mobile lg:text-exercise-instruction"}>
            {exercise.type === "error_correction"
              ? t("Corrected sentence")
              : exercise.type === "sentence_transformation"
                ? t("Your transformation")
                : t("Your answer")}
            {input}
          </label>
        )
      )}
      {checked && (
        <section
          className={
            paper + " border-2 " + (correct ? "border-primary" : "border-error")
          }
        >
          <h2
            className={
              "text-exercise-instruction-mobile lg:text-exercise-instruction " +
              (correct ? "text-primary" : "text-error")
            }
          >
            {correct ? t("Correct!") : t("Not quite! Here is why:")}
          </h2>
          <p role="status" className="my-3">
            {exercise.explanation}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-outline-variant bg-surface-container-low p-3">
            {t("Correct pattern: {answers}", { answers: expectedAnswers(exercise).join(" / ") })}
            <button type="button" className={primary} onClick={reset}>
              {t("Try Again")}</button>
          </div>
        </section>
      )}
      {quiz?.footer}
    </>
  );
  return (
    <form
      className="min-w-0 font-exercise normal-case"
      onSubmit={(e) => {
        e.preventDefault();
        if (!answer.trim()) return;
        if (quiz?.disabled) return;
        if (quiz || checked) advance(answer);
        else setChecked(true);
      }}
    >
      <StudioWorkspace
        sidebar={!quiz && (
          <StudioSidebar label={t("Practice controls")}>
            <h2 className="text-title-lg">{t("Practice")}</h2>
            <details className="rounded border border-outline-variant bg-surface-container-low p-3">
              <summary className="min-h-11 cursor-pointer content-center font-semibold">
                {t("Hint")}</summary>
              <p className="mt-2 wrap-anywhere text-body-lg">
                {exercise.hint?.trim() || fallbackHints[exercise.type]}
              </p>
            </details>
            <button
              className={primary + " w-full"}
              type="submit"
              disabled={!answer.trim()}
            >
              {checked
                ? last
                  ? t("Finish practice")
                  : t("Next question")
                : t("Check answer")}
            </button>
          </StudioSidebar>
        )}
      >
        {content}
      </StudioWorkspace>
    </form>
  );
}
