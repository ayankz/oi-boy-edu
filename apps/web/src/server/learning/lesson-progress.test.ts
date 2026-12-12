import { beforeEach, describe, expect, it, vi } from "vitest";
import { isCorrect, scoreExercises, type Exercise } from "@/entities/learning-content";
import { completeLessonWithoutQuiz, getUserProgress, startLesson, submitQuizAnswers } from "@/server/learning/lesson-progress";

const { session, resolveLesson, getFirestore, timestamp } = vi.hoisted(() => ({
  session: vi.fn(), resolveLesson: vi.fn(), getFirestore: vi.fn(), timestamp: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/firebase/admin", () => ({ getFirebaseAdminApp: () => "admin" }));
vi.mock("@/server/auth/session", () => ({ getSession: session }));
vi.mock("@/server/wordpress/course-content", () => ({ getCourseLesson: resolveLesson }));
vi.mock("firebase-admin/firestore", () => ({ getFirestore, FieldPath: { documentId: () => "documentId" }, FieldValue: { serverTimestamp: timestamp } }));

const path = { courseSlug: "english", moduleSlug: "verbs", lessonSlug: "present" };
const question = { type: "single_choice", correctAnswer: "is" };
const selection = { course: { id: 5 }, module: { id: 7 }, lesson: { id: 9, quiz: Array(5).fill(question) } };
const ref = "lesson reference";
const tx = { get: vi.fn(), create: vi.fn(), update: vi.fn() };
const progress = {
  doc: vi.fn(() => ref),
  where: vi.fn(),
  get: vi.fn(),
  firestore: { runTransaction: vi.fn((work: (transaction: typeof tx) => Promise<void>) => work(tx)) },
};
const subcollection = vi.fn(() => progress);
const userDoc = vi.fn(() => ({ collection: subcollection }));
const collection = vi.fn(() => ({ doc: userDoc }));

beforeEach(() => {
  vi.clearAllMocks();
  session.mockResolvedValue({ uid: "signed-in" });
  resolveLesson.mockResolvedValue(selection);
  getFirestore.mockReturnValue({ collection });
  timestamp.mockReturnValue("SERVER_TIME");
  tx.get.mockResolvedValue({ exists: false });
});

describe("lesson progress", () => {
  it("starts the canonical lesson in the authenticated user's collection", async () => {
    await startLesson(path);
    expect(resolveLesson).toHaveBeenCalledWith("english", "verbs", "present");
    expect(getFirestore).toHaveBeenCalledWith("admin");
    expect(collection).toHaveBeenCalledWith("users");
    expect(userDoc).toHaveBeenCalledWith("signed-in");
    expect(subcollection).toHaveBeenCalledWith("lessonProgress");
    expect(progress.doc).toHaveBeenCalledWith("9");
    expect(tx.get).toHaveBeenCalledWith(ref);
    expect(tx.create).toHaveBeenCalledWith(ref, {
      courseId: 5, moduleId: 7, lessonId: 9, status: "in_progress", quizScore: null,
      startedAt: "SERVER_TIME", updatedAt: "SERVER_TIME", completedAt: null,
    });
  });

  it.each([3, 4, 5])("grades %i correct answers on the server and preserves startedAt", async correct => {
    tx.get.mockResolvedValue({ exists: true, get: () => "in_progress" });
    const answers = Array.from({ length: 5 }, (_, i) => i < correct ? "is" : "was");
    expect(await submitQuizAnswers(path, answers)).toBe(correct * 20);
    expect(tx.update).toHaveBeenCalledWith(ref, {
      courseId: 5, moduleId: 7, lessonId: 9, quizScore: correct * 20,
      status: correct >= 4 ? "completed" : "in_progress",
      completedAt: correct >= 4 ? "SERVER_TIME" : null, updatedAt: "SERVER_TIME",
    });
  });

  it.each(["fill_in_the_blank", "error_correction", "sentence_transformation"] as const)(
    "uses the same %s evaluation for Practice, Quiz review and server grading", async type => {
      const base = { id: "text", level: "A1", instruction: "Answer", question: "Question", explanation: "Explanation" } as const;
      const quiz: Exercise[] = [
        { ...base, type, acceptedAnswers: ["I have finished.", "I've finished."] },
        { ...base, id: "question", type, acceptedAnswers: ["Have you ever seen snow?"] },
        { ...base, id: "negative", type, acceptedAnswers: ["She has not been to Astana.", "She hasn't been to Astana."] },
        { ...base, id: "contraction", type, acceptedAnswers: ["He's finished."] },
        { ...base, id: "ordering", type: "word_ordering", words: ["finished.", "I've"], correctOrder: ["I've", "finished."] },
        { ...base, id: "choice", type: "single_choice", options: ["is", "has"], correctAnswer: "is" },
      ];
      resolveLesson.mockResolvedValue({ ...selection, lesson: { id: 9, quiz } });

      const correctAnswers = ["  i’ve  finished  ", "have YOU ever seen snow", "She hasn’t been to Astana", "He’s finished", "I've finished.", "is"];
      const wrongAnswers = ["I has finished", "Have you ever saw snow?", "She has not gone to Astana", "He is finished", "I've finished", "IS"];
      for (const [answers, expectedScore] of [[correctAnswers, 100], [wrongAnswers, 0]] as const) {
        const originalAnswers = [...answers];
        const originalQuiz = structuredClone(quiz);
        expect(quiz.map((exercise, i) => isCorrect(exercise, answers[i])))
          .toEqual(Array(quiz.length).fill(expectedScore === 100));
        const practiceScore = scoreExercises(quiz, answers) * 100 / quiz.length;
        expect(practiceScore).toBe(expectedScore);
        expect(await submitQuizAnswers(path, answers)).toBe(practiceScore);
        expect(tx.create).toHaveBeenLastCalledWith(ref, expect.objectContaining({ quizScore: expectedScore }));
        expect(answers).toEqual(originalAnswers);
        expect(quiz).toEqual(originalQuiz);
      }
    },
  );

  it("allows manual completion only for lessons without a quiz, including before start", async () => {
    await expect(completeLessonWithoutQuiz(path)).rejects.toThrow("Pass the quiz");
    resolveLesson.mockResolvedValue({ ...selection, lesson: { id: 9, quiz: [] } });
    await expect(submitQuizAnswers(path, [])).rejects.toThrow("no quiz");
    await completeLessonWithoutQuiz(path);
    expect(tx.create).toHaveBeenCalledTimes(1);
    expect(tx.create).toHaveBeenCalledWith(ref, expect.objectContaining({
      status: "completed", quizScore: null, startedAt: "SERVER_TIME", completedAt: "SERVER_TIME",
    }));
  });

  it("acknowledges a repeated failed quiz result without rewriting the same progress", async () => {
    const stored = { status: "in_progress", quizScore: 0, courseId: 5, moduleId: 7 };
    tx.get.mockResolvedValue({ exists: true, get: (key: keyof typeof stored) => stored[key] });
    expect(await submitQuizAnswers(path, Array(5).fill("was"))).toBe(0);
    expect(tx.update).not.toHaveBeenCalled();
  });

  it("keeps completed progress when a visit or a failed attempt arrives later", async () => {
    tx.get.mockResolvedValue({ exists: true, get: () => "completed" });
    await startLesson(path);
    await submitQuizAnswers(path, Array(5).fill("was"));
    expect(tx.create).not.toHaveBeenCalled();
    expect(tx.update).not.toHaveBeenCalled();
  });

  it("rejects invalid lesson paths and malformed submissions before writing", async () => {
    resolveLesson.mockResolvedValueOnce(null);
    await expect(startLesson(path)).rejects.toThrow("Lesson not found");
    for (const invalid of [100, ["is"], Array(5).fill(100)]) {
      await expect(submitQuizAnswers(path, invalid as string[])).rejects.toThrow("one answer");
    }
    expect(progress.firestore.runTransaction).not.toHaveBeenCalled();
  });

  it("never writes progress for an unavailable lesson", async () => {
    resolveLesson.mockResolvedValue({ ...selection, lesson: null });
    await expect(startLesson(path)).rejects.toThrow("Lesson not found");
    await expect(submitQuizAnswers(path, ["is"])).rejects.toThrow("Lesson not found");
    await expect(completeLessonWithoutQuiz(path)).rejects.toThrow("Lesson not found");
    expect(progress.firestore.runTransaction).not.toHaveBeenCalled();
  });

  it("rejects signed-out reads and writes before accessing Firestore or WordPress", async () => {
    session.mockResolvedValue(null);
    await expect(getUserProgress()).rejects.toThrow("Authentication required");
    await expect(startLesson(path)).rejects.toThrow("Authentication required");
    expect(getFirestore).not.toHaveBeenCalled();
    expect(resolveLesson).not.toHaveBeenCalled();
  });

  it("reads only published lesson IDs in batches within the Firestore query limit", async () => {
    const get = vi.fn().mockResolvedValue({ docs: [] });
    progress.where.mockReturnValue({ get });
    const ids = Array.from({ length: 31 }, (_, i) => i + 1);
    await getUserProgress(ids);
    expect(progress.where.mock.calls).toEqual([
      ["documentId", "in", ids.slice(0, 30).map(String)], ["documentId", "in", ["31"]],
    ]);
    await getUserProgress([]);
    expect(get).toHaveBeenCalledTimes(2);
    expect(progress.get).not.toHaveBeenCalled();
  });

  it("reads only the current user's progress", async () => {
    const row = { lessonId: 9, quizScore: 80 };
    progress.get.mockResolvedValue({ docs: [{ data: () => row }] });
    expect(await getUserProgress()).toEqual([row]);
    expect(collection).toHaveBeenCalledWith("users");
    expect(userDoc).toHaveBeenCalledWith("signed-in");
    expect(subcollection).toHaveBeenCalledWith("lessonProgress");
  });
});
