"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MAX_PLAN_COURSES, MAX_LESSONS_PER_DAY, type LearningPlan } from "@/entities/learning-plan";
import { OiButton, SearchInput } from "@/shared/ui";
import { planDraft, validateDraft, type CourseOption, type Draft, type SavePlan, type SavePlanResult } from "../model/editor";
import "./learning-plan-editor.css";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function LearningPlanEditor({ plan, courses, saveAction, editable, children }: {
  plan: LearningPlan | null; courses: CourseOption[]; saveAction: SavePlan; editable: boolean; children: ReactNode;
}) {
  const router = useRouter();
  const [lastSaved, setLastSaved] = useState<LearningPlan | null>(null);
  const activePlan = lastSaved && lastSaved.revision > (plan?.revision ?? 0) ? lastSaved : plan;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => planDraft(plan));
  const [revision, setRevision] = useState(plan?.revision ?? 0);
  const [backup, setBackup] = useState<Draft | null>(null);
  const [conflict, setConflict] = useState<Extract<SavePlanResult, { kind: "conflict" }> | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState("");
  const [clear, setClear] = useState(false);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  // Re-read server Progress on return; no polling, Firebase listener or local completion flags.
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible" && !editing) router.refresh(); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => { window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); window.removeEventListener("pageshow", refresh); };
  }, [editing, router]);

  const title = (id: number) => courses.find(course => course.id === id)?.title ?? "Course no longer published";
  function open() {
    setDraft(planDraft(activePlan, Intl.DateTimeFormat().resolvedOptions().timeZone));
    setRevision(activePlan?.revision ?? 0); setFields({}); setMessage(""); setConflict(null); setBackup(null); setClear(false);
    setEditing(true);
    requestAnimationFrame(() => heading.current?.focus());
  }
  function close() {
    setEditing(false); setMessage(""); setConflict(null);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  function update(index: number, changes: Partial<Draft["courses"][number]>) {
    setDraft(previous => ({ ...previous, courses: previous.courses.map((course, i) => i === index ? { ...course, ...changes } : course) }));
  }
  function error(path: string) {
    return fields[path] ? <p id={`error-${path}`} className="text-body-md text-error" role="alert">{fields[path]}</p> : null;
  }
  const available = courses.filter(course => !draft.courses.some(selected => selected.courseId === course.id)
    && course.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()));

  return <section className="plan-panel min-w-0" aria-labelledby="plan-heading" aria-busy={pending}>
    <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div><p className="mb-1 font-mono text-label-sm text-primary">YOUR DAILY STUDY DESK</p>
        <h2 ref={heading} tabIndex={-1} id="plan-heading" className="font-headline text-headline-sm md:text-headline-md">{editing ? "Edit Learning Plan" : "Today’s Learning Plan"}</h2></div>
      {!editing && <OiButton ref={trigger} onClick={open} variant="secondary" disabled={!editable}>{activePlan ? "Edit Plan" : "Create Plan"}</OiButton>}
    </header>
    {editing ? <form ref={form} noValidate className="plan-editor flex flex-col gap-5" onSubmit={event => {
      event.preventDefault(); setMessage("");
      const checked = validateDraft(draft, clear);
      if (!checked.settings) {
        setFields(checked.fields); setMessage("Check the highlighted fields before saving.");
        requestAnimationFrame(() => {
          const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
          (invalid?.querySelector<HTMLElement>("input") ?? invalid)?.focus();
        });
        return;
      }
      setFields({});
      startTransition(async () => {
        try {
          const result = await saveAction(checked.settings, revision);
          if (result.kind === "saved") { setLastSaved(result.plan); close(); router.refresh(); }
          else if (result.kind === "conflict") { setConflict(result); setMessage(""); }
          else { setMessage(result.message); setFields(result.fields ?? {}); }
        } catch { setMessage("Could not save. Your edits are still here. Please try again."); }
      });
    }}>
      <p className="text-body-md text-on-surface-variant">Choose your courses and a pace that fits your week. Each course has its own schedule.</p>
      {conflict && <div role="alert" className="rounded-default border border-primary-container bg-surface-container-low p-4">
        <h3 className="text-title-md">Your saved plan changed</h3>
        <p className="mt-1 text-body-md">Your edits are preserved. Review the latest saved settings before saving again.</p>
        <ul className="my-3 space-y-1 text-body-md">{conflict.current?.courses.map(course => <li key={course.courseId}>{title(course.courseId)} · {course.weekdays.map(day => weekdays[day - 1].slice(0, 3)).join(", ")} · {course.lessonsPerDay} per day</li>)}</ul>
        <p className="mb-3 text-body-md">Time zone: {conflict.current?.timeZone ?? "No saved plan"}</p>
        <OiButton variant="secondary" onClick={() => { setBackup(draft); setDraft(planDraft(conflict.current)); setRevision(conflict.current?.revision ?? 0); setConflict(null); setFields({}); setClear(false); }}>Load Latest Settings</OiButton>
      </div>}
      {backup && <div className="flex flex-wrap items-center gap-2 rounded-default border border-outline-variant p-3 text-body-md"><span>Latest settings loaded. Your earlier draft is kept.</span><OiButton variant="secondary" onClick={() => { setDraft(backup); setBackup(null); setMessage("Your draft has been restored over the latest settings. Review it before saving."); }}>Restore My Draft</OiButton></div>}
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-5">
        <label className="flex flex-col gap-1.5 text-label-lg">Plan Time Zone
          <input value={draft.timeZone} onChange={event => setDraft({ ...draft, timeZone: event.target.value })} required
            aria-invalid={!!fields.timeZone} aria-describedby="timezone-help error-timeZone" className="plan-input" list="plan-timezones" />
          <datalist id="plan-timezones">{Array.from(new Set([draft.timeZone, "UTC", ...Intl.supportedValuesOf("timeZone")])).filter(Boolean).map(zone => <option key={zone} value={zone} />)}</datalist>
          <span id="timezone-help" className="text-body-md text-on-surface-variant">Your study day follows this time zone.</span>{error("timeZone")}
        </label>
        <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
          <div className="mb-3 flex items-baseline justify-between gap-2"><h3 className="text-title-md">Add a Course</h3><span className="font-mono text-label-sm">{draft.courses.length}/{MAX_PLAN_COURSES}</span></div>
          <SearchInput label="Search published courses" placeholder="Search published courses" value={search} onChange={event => setSearch(event.target.value)} />
          <div className="mt-3 flex flex-col gap-2 sm:flex-row"><label className="min-w-0 flex-1"><span className="sr-only">Published course</span><select className="plan-input w-full" value={chosen} onChange={event => setChosen(event.target.value)}>
            <option value="">Choose a published course</option>{available.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select></label><OiButton variant="secondary" disabled={!available.some(course => String(course.id) === chosen) || draft.courses.length >= MAX_PLAN_COURSES} onClick={() => {
            const courseId = Number(chosen); setDraft({ ...draft, courses: [...draft.courses, { courseId, weekdays: [], lessonsPerDay: "" }] }); setChosen(""); setClear(false);
          }}>Add Course</OiButton></div>
          {!available.length && <p className="mt-2 text-body-md">{courses.length ? "No more matching courses." : "No published courses are available."}</p>}
        </div>
        {draft.courses.map((course, index) => <fieldset key={course.courseId} className="min-w-0 rounded-lg border border-outline-variant p-4">
          <legend className="max-w-full px-1 text-title-md break-words">{title(course.courseId)}</legend>
          <div className="mb-3 flex justify-end"><button className="min-h-11 px-2 text-label-lg text-primary underline" type="button" onClick={() => setDraft({ ...draft, courses: draft.courses.filter(selected => selected.courseId !== course.courseId) })} aria-label={`Remove ${title(course.courseId)}`}>Remove</button></div>
          {!courses.some(published => published.id === course.courseId) && <p role="alert" className="mb-3 text-body-md text-error">This course is no longer published. Remove it before saving.</p>}
          <fieldset aria-invalid={!!fields[`courses.${index}.weekdays`]} aria-describedby={`error-courses.${index}.weekdays`}>
            <legend className="mb-2 text-label-lg">Study Days</legend><div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {weekdays.map((day, i) => <label key={day} className={`weekday-choice flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-default border px-1 text-label-md ${course.weekdays.includes(i + 1) ? "border-primary-container bg-primary-container text-on-primary-container" : "border-outline-variant bg-surface-bright"}`}>
                <input type="checkbox" aria-label={`${title(course.courseId)} ${day}`} checked={course.weekdays.includes(i + 1)} onChange={event => update(index, { weekdays: event.target.checked ? [...course.weekdays, i + 1].sort() : course.weekdays.filter(day => day !== i + 1) })} /><span aria-hidden="true">{day.slice(0, 3)}</span>
              </label>)}
            </div>{error(`courses.${index}.weekdays`)}
          </fieldset>
          <label className="mt-4 flex flex-col items-start gap-1.5 text-label-lg">Lessons per Study Day
            <input className="plan-input w-28" type="number" inputMode="numeric" min={1} max={MAX_LESSONS_PER_DAY} step={1} required value={course.lessonsPerDay} onChange={event => update(index, { lessonsPerDay: event.target.value })} aria-invalid={!!fields[`courses.${index}.lessonsPerDay`]} aria-describedby={`error-courses.${index}.lessonsPerDay`} />{error(`courses.${index}.lessonsPerDay`)}
          </label>
        </fieldset>)}
        {error("courses")}
        {!draft.courses.length && activePlan && <label className="flex min-h-11 items-center gap-2 text-body-md"><input type="checkbox" checked={clear} onChange={event => setClear(event.target.checked)} />Clear my saved course schedule</label>}
      </fieldset>
      <p className="text-body-md text-on-surface-variant">Already assigned lessons stay in today’s plan. Schedule changes apply to new days; an empty day can be regenerated.</p>
      {message && <p role="status" className="text-body-md text-primary">{message}</p>}
      <div className="flex flex-wrap gap-3 border-t border-outline-variant pt-4"><OiButton type="submit" disabled={pending || !!conflict}>{pending ? "Saving…" : "Save Plan"}</OiButton><OiButton variant="secondary" disabled={pending} onClick={close}>Cancel</OiButton></div>
    </form> : children}
  </section>;
}
