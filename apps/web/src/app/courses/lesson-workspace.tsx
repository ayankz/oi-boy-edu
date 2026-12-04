"use client";

import { useState, type ReactNode } from "react";
import type { Exercise } from "@/lib/schemas/exercise.schema";
import { LessonExercises } from "./lesson-exercises";

type Stage = "Explanation" | "Practice" | "Quiz";

export function LessonWorkspace({ title, videoId, practice, quiz, submitAction, completeAction }: {
  title: ReactNode;
  videoId?: string | null;
  practice: Exercise[];
  quiz: Exercise[];
  submitAction: (answers: string[]) => Promise<number>;
  completeAction?: () => Promise<void>;
}) {
  const [stage, setStage] = useState<Stage>("Explanation");
  return (
    <section aria-label="Lesson workspace" className="rounded-lg border border-outline-variant bg-surface-bright p-4 md:p-6">
      <header className="mb-4">
        <p className="text-label-md text-primary">Current Lesson</p>
        <h1 className="font-headline text-headline-md">{title}</h1>
      </header>
      <nav aria-label="Lesson stages" className="mb-4 grid grid-cols-3 gap-2 border-b border-outline-variant pb-3 sm:flex">
        {(["Explanation", "Practice", "Quiz"] as const).map(item => (
          <button key={item} type="button" aria-current={stage === item ? "step" : undefined}
            onClick={() => setStage(item)}
            className={`min-h-11 rounded px-2 py-2 text-label-md sm:px-4 sm:text-label-lg ${stage === item ? "bg-inverse-surface text-inverse-on-surface" : "border border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container"}`}>
            {item}
          </button>
        ))}
      </nav>
      {stage === "Explanation" ? (
        <div className="space-y-4">
          {videoId ? <iframe className="aspect-video w-full rounded-lg border border-on-surface bg-inverse-surface" src={`https://www.youtube-nocookie.com/embed/${videoId}`} title="Lesson video" loading="lazy" allowFullScreen /> :
            <div className="flex aspect-video items-center justify-center rounded-lg border border-outline-variant bg-surface-container-low p-6 text-center text-on-surface-variant">No lesson video is available yet.</div>}
          <button type="button" onClick={() => setStage("Practice")} className="min-h-11 rounded bg-primary-container px-5 py-2.5 text-label-lg text-on-primary-container hover:bg-primary">Continue to Practice →</button>
        </div>
      ) : <LessonExercises mode={stage} practice={practice} quiz={quiz} submitAction={submitAction} completeAction={completeAction} />}
    </section>
  );
}
