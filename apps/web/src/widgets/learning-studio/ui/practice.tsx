"use client";

import { useTranslations, type MessageKey } from "@/shared/i18n";

import { useState, type ReactNode } from "react";
import { scoreExercises } from "@/entities/learning-content";
import { ExerciseQuestion } from "./exercise-question";
import type { Exercise } from "@/entities/learning-content";
import {
  StudioLayout,
  paper,
  primary,
  type StudioContext,
} from "./studio-layout";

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
  const t = useTranslations();
  const [answers, setAnswers] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<MessageKey | "">("");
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
    >
      {exercise ? (
        <ExerciseQuestion
          key={exercise.id + "-" + answers.length}
          exercise={exercise}
          context={context}
          last={answers.length + 1 === exercises.length}
          advance={(answer) => setAnswers([...answers, answer])}
        />
      ) : (
        <div className={paper}>
          <h1 className="font-headline text-headline-md">
            {exercises.length ? t("Practice complete") : t("Practice")}
          </h1>
          <p role="status" className={exercises.length ? "font-mono font-medium" : undefined}>
            {exercises.length
              ? t("Score: {score} / {total}", { score: scoreExercises(exercises, answers), total: exercises.length })
              : t("No practice questions are available for this lesson.")}
          </p>
          {!!exercises.length && (
            <button className={primary} onClick={() => setAnswers([])}>
              {t("Restart practice")}</button>
          )}
        </div>
      )}
      {completeAction && (
        <button
          className="min-h-11 justify-self-start underline"
          disabled={saving}
          onClick={complete}
        >
          {saving ? t("Saving…") : t("Mark lesson complete")}
        </button>
      )}
      {error && <p role="alert">{t(error)}</p>}
    </StudioLayout>
  );
}
