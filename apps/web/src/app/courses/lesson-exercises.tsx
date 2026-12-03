"use client";

import { useState } from "react";
import type { Exercise } from "../../lib/schemas/exercise.schema";
import { expectedAnswers, isCorrect, scoreExercises } from "../../lib/exercise-engine";

type Mode = "Practice" | "Quiz";

type SubmitQuiz = (answers: string[]) => Promise<number>;

export function LessonExercises({ practice, quiz, submitAction, completeAction }: {
  practice: Exercise[];
  quiz: Exercise[];
  submitAction: SubmitQuiz;
  completeAction?: () => Promise<void>;
}) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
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
    <section className="space-y-2" aria-label="Lesson exercises">
      <button type="button" className="underline" onClick={() => setMode("Practice")}>Practice</button>
      {(quiz.length > 0 || completeAction) && " · "}
      {quiz.length > 0 && <button type="button" className="underline" onClick={() => setMode("Quiz")}>Quiz</button>}
      {!quiz.length && completeAction && <button className="underline" disabled={saving} onClick={complete}>
        {saving ? "Saving…" : "Mark lesson complete"}
      </button>}
      {error && <p role="alert">{error}</p>}
      {mode && <ExerciseSession key={mode} mode={mode} submitAction={submitAction} exercises={mode === "Practice" ? practice : quiz} />}
    </section>
  );
}

function ExerciseSession({ mode, exercises, submitAction }: { mode: Mode; exercises: Exercise[]; submitAction: SubmitQuiz }) {
  const [score, setScore] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [finished, setFinished] = useState(false);
  const practice = mode === "Practice";
  const answer = answers[index] ?? "";

  function setAnswer(value: string) {
    setAnswers(previous => [...previous.slice(0, index), value]);
  }

  function restart() {
    setScore(null);
    setError("");
    setIndex(0);
    setAnswers([]);
    setChecked(false);
    setFinished(false);
  }

  if (!exercises.length) return <p>No {mode.toLowerCase()} questions are available for this lesson.</p>;
  const exercise = exercises[index];
  const last = index === exercises.length - 1;

  return (
    <section className="space-y-2">
      <h2 className="font-semibold">{mode}</h2>
      {error && <p role="alert">{error}</p>}
      {finished ? (
        <>
          <p role="status">{practice ? `Practice complete. Score: ${scoreExercises(exercises, answers)} / ${exercises.length}` : `Quiz submitted. Attempt score: ${Number(score?.toFixed(2))}%`}</p>
          {!practice && (
            <ol className="list-decimal space-y-2 pl-6" aria-label="Answer review">
              {exercises.map((item, i) => (
                <li key={item.id}>
                  <p>{item.question}</p>
                  <p>Your answer: {answers[i]} ({isCorrect(item, answers[i]) ? "correct" : "incorrect"})</p>
                  <p>Accepted answers: {expectedAnswers(item).join(" / ")}</p>
                  <p>{item.explanation}</p>
                </li>
              ))}
            </ol>
          )}
        </>
      ) : (
        <form className="space-y-2" onSubmit={async event => {
          event.preventDefault();
          if (saving || !answer.trim()) return;
          if (practice && !checked) {
            setChecked(true);
          } else if (last) {
            if (!practice) {
              setSaving(true);
              setError("");
              try {
                setScore(await submitAction(answers));
              } catch {
                setError("Could not save your quiz. Your answers are ready to submit again.");
                return;
              } finally {
                setSaving(false);
              }
            }
            setFinished(true);
          } else {
            setIndex(index + 1);
            setChecked(false);
          }
        }}>
          <p>Question {index + 1} of {exercises.length}</p>
          <p>{exercise.instruction}</p>
          <fieldset disabled={checked || saving}>
            <legend>{exercise.question}</legend>
            {exercise.type === "single_choice" ? exercise.options.map(option => (
              <label className="block" key={option}>
                <input type="radio" name="answer" checked={answer === option} onChange={() => setAnswer(option)} /> {option}
              </label>
            )) : (
              <>
                {exercise.type === "word_ordering" && <p>Words to arrange: {exercise.words.join(" · ")}</p>}
                <label>Your answer <input className="border" value={answer} onChange={event => setAnswer(event.target.value)} /></label>
              </>
            )}
          </fieldset>
          {practice && exercise.hint && <details key={exercise.id}><summary>Hint</summary>{exercise.hint}</details>}
          {checked && (
            <>
              <p role="status">{isCorrect(exercise, answer) ? "Correct." : "Incorrect."} {exercise.explanation}</p>
              <button type="button" className="underline" onClick={() => { setAnswer(""); setChecked(false); }}>Retry question</button>
            </>
          )}
          <button className="block underline disabled:opacity-50" type="submit" disabled={saving || !answer.trim()}>
            {saving ? "Saving…" : practice && !checked ? "Check answer" : last ? (practice ? "Finish practice" : "Submit quiz") : "Next question"}
          </button>
        </form>
      )}
      <button className="underline" type="button" onClick={restart} disabled={saving}>Restart {mode.toLowerCase()}</button>
    </section>
  );
}
