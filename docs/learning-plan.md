# Personal learning plan (AYA-112)

This stage adds domain rules and server-only persistence/use cases. It does not
connect the Dashboard, add public endpoints, modify Progress or provision resources.
The implementation plan and acceptance criteria are recorded in
[AYA-112](https://linear.app/ayan87/issue/AYA-112/personal-learning-plan-per-course-schedules-and-persisted-daily).

## Data model

All records live below `users/{session.uid}` in the existing Firestore database.
The UID comes exclusively from the verified server session, never a caller's input.

| Document | Fields |
| --- | --- |
| `learningPlan/current` | `schemaVersion: 1`, increasing `revision`, IANA `timeZone`, `courses[]`, server `updatedAt` |
| `dailyLearningPlans/{YYYY-MM-DD}` | `schemaVersion: 1`, local `date`, snapshot `timeZone`, `planRevision`, `courses[]`, server `createdAt` |
| `lessonProgress/{lessonId}` (existing) | Unchanged; sole source of lesson completion |

A plan course contains `courseId`, unique ISO `weekdays` (1 Monday through 7 Sunday)
and `lessonsPerDay`. The selected courses are unique. An empty course list clears
the plan. A selected course needs at least one weekday. Validation bounds the plan
to 20 courses and each daily quota to 1–10 integer lessons to keep snapshots
bounded. Unknown fields (including UID, revision or completion flags) are rejected.

A daily course contains `courseId` and ordered `lessons[]` with only `moduleId`
and `lessonId`. No copied lesson titles, course content, completion flags, quiz
results or statistics are stored. Renderers must resolve current published content
and join existing Progress. If a referenced item is later unpublished, mark it
unavailable or omit it from presentation without replacing its assignment.

## Architecture and generation

- `entities/learning-plan` owns input validation, types, local calendar calculation
  and pure schedule generation. Structural inputs avoid same-layer entity imports.
- `server/learning/learning-plan.ts` authenticates and orchestrates existing
  WordPress readers and the repository. There is no client Firebase access.
- `server/learning/plan-repository.ts` owns Firestore transactions. The shared
  `server/firebase/user-document.ts` session boundary is also used by Progress.

`saveLearningPlan(input, expectedRevision)` validates settings, a nonnegative
integer revision and selected IDs against `getCourses()`. The caller supplies the
revision it last read (`0` only for creation). The transaction validates the stored
plan and compares its current revision with `expectedRevision` before writing
revision + 1. A stale save throws `PlanRevisionConflictError` without writing;
callers must reload and reconcile edits instead of blindly retrying stale settings.
Published but empty courses may be
selected; they produce no invented assignments. Existing WordPress readers request
`status=publish`, enforce published schemas, paginate, order results, and exclude
malformed lessons. Generation filters module/course and lesson/module relationships,
then orders modules and lessons by `order`, breaking ties by ID.

`getTodaysLearningPlan()` returns null for an unconfigured user. Otherwise it
returns an existing reusable local-date snapshot without a WordPress dependency. On first
request it loads published content and runs a transaction that re-reads the latest
plan, checks for an existing snapshot, reads that user's Progress and creates the
day, or replaces an entirely empty snapshot from an older settings revision.
A competing plan update or Progress write during the transaction causes Firestore
to retry; competing generation rechecks the winning snapshot before writing.
Once any lesson is assigned, the whole day is frozen.
WordPress errors propagate and do not persist an empty fallback. Content uses the
existing WordPress cache policy (60 seconds), not a new content store.

Each scheduled course selects its first unfinished lessons up to its own quota.
Only Progress rows with matching course/module/lesson ancestry and `completed`
status exclude a lesson. Started/failed lessons remain eligible. Fewer available
lessons produce a smaller list; finished/empty courses produce an empty list.

## Calendar and snapshot policies

- Generation is on demand, with no cron, task queue or background top-up.
- The server clock and the plan's IANA timezone determine the date and weekday;
  no caller-supplied date is accepted by the application use case.
- A snapshot with any assigned lesson is immutable, even after all assigned lessons
  are completed. Reloading, clearing or editing settings cannot replace or extend
  it, including its empty course groups.
- An entirely empty snapshot (no courses, a rest day, or all course lesson arrays
  empty) can be regenerated on demand after its settings revision changes. Without
  a revision change it is reused; content/Progress changes alone do not refill it.
  Regeneration rechecks both conditions in the transaction. Upstream or validation
  failure preserves the stored empty snapshot.
- Missed days are not backfilled. Unfinished lessons are eligible again on the next
  scheduled day, according to current Progress. No separate overdue queue exists.
- Timezone edits use the newly selected local calendar. A snapshot already stored
  for that date is reused if it has assignments or the same revision, retaining its
  original timezone/revision. An empty older-revision snapshot may be regenerated. Crossing into
  another date can create that date's snapshot; there is no rolling 24-hour quota.
- A saved course that is subsequently unpublished is excluded from new snapshots;
  orphan modules/lessons are excluded. Existing snapshots retain their IDs.

## Runtime validation

`LearningPlanSchema` and `DailyPlanSchema` validate Firestore domain fields on every
read, including transaction reads. Daily dates must match their document IDs.
Stored schemas validate version, positive IDs/revisions, IANA timezone, calendar
date, limits and uniqueness. Unused metadata such as server timestamps is stripped
from returned domain values. `CompletionSchema` validates the course/module/lesson
IDs and status consumed from each Progress record; other Progress fields and all
existing Progress operations remain unchanged. Invalid stored data throws a Zod
validation error (date/document mismatch throws an explicit error) before writes,
rather than being silently trusted, skipped or replaced. No production mocks or
migration are introduced; existing records outside the new limits fail validation.

## Verification and integration limits

Vitest covers independent schedules/quotas, ordering, publication/hierarchy,
Progress filtering, finished/empty courses, rest days, DST/calendar boundaries,
input/storage validation, limits, authentication, UID isolation, revision conflicts,
immutable assigned days, empty-day regeneration, parallel requests and upstream
failures. Repository tests use an in-memory SDK
boundary double with serial transactions. They do not verify Firestore's real
retry protocol, IAM or database rules; no emulator/cloud writes are performed.
Existing WordPress client tests verify publication validation and request behavior.

Next stage: expose these use cases through authenticated application interactions,
resolve assigned IDs against current published content, join Progress for display,
and implement/approve Dashboard changes under the mandatory UI workflow.

## Required follow-up: Firestore Emulator integration testing

Before final persistence acceptance, add and run Firestore Emulator integration
tests with isolated users and no production credentials. Unit tests cannot verify
the real SDK transaction protocol. Required scenarios:

- Simultaneous initial/same-revision settings saves: one success, one revision
  conflict, no lost update.
- Competing day creation and stale-empty regeneration: one winning snapshot,
  no overwrite or top-up once any lesson is assigned.
- Settings and Progress writes during generation: SDK locking/retry behavior,
  consistent re-reads, no partial writes.
- Malformed stored plans/days/consumed Progress fields: validation failure and
  preservation of records.
- User path isolation and real Firestore timestamp/serialization behavior.

This follow-up is recorded, not implemented or claimed as passed in this PR.
Emulator tests do not replace production IAM/security review: the Admin SDK uses
IAM and bypasses Firestore client security rules.
