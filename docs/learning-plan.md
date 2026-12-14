# Personal learning plan (AYA-112)

AYA-112 adds domain rules and server-only persistence/use cases. The latest AYA-113
product revision disconnects plans/editor from Dashboard; the Engine and saved
plans remain intact, with no plan reads or writes from Dashboard.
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
Firestore serializes overlapping settings/Progress writes with transaction locks
and retries aborted transactions. Retried generation re-reads the plan, Progress
and winning snapshot before writing.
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
failures. Unit repository tests use an in-memory SDK boundary double with serial
transactions. Real SDK transaction behavior is covered separately by the Firestore
Emulator suite below. No production/cloud database writes are performed.
Existing WordPress client tests verify publication validation and request behavior.

The retained, currently disconnected editor saves through an authenticated Server Action with
`expectedRevision`, preserving drafts on errors/conflicts. Loading latest settings
keeps a recoverable draft; restoring it requires review and an explicit save.
Confirmed save revisions prevent reopening stale form props during router refresh.
The retained weekly read projection reads only saved past days and today's snapshot; future
days show schedule capacity, never formed lessons. Historical completion requires
Progress `completedAt` no later than the saved day in its original timezone.
Unknown history and dependency failures remain distinct from rest or zero progress.
Dashboard no longer calls these plan/editor/week services: it uses only the
published WordPress catalog and existing Firestore Progress for started courses.
Responsive screenshot candidates and their approval status are documented in
`apps/web/visual-tests/README.md`. Visual approval is still required before merge.

## Firestore Emulator integration tests

Prerequisites: Node 24, installed web dependencies (`npm ci` in `apps/web`), and
Java 21+ JRE/JDK on PATH or via `JAVA_HOME`. No Docker, Firebase CLI, Firebase login,
cloud credentials or real Firebase project are needed.

From the repository root:

```sh
make test-learning-plan-firestore
```

For a JRE/JDK outside PATH:

```sh
JAVA_HOME=/absolute/path/to/java-home make test-learning-plan-firestore
```

The Makefile invokes `npm run test:firestore`. The Node runner downloads the official
Firestore Emulator 1.22.0 JAR on first use (~130 MiB), verifies its pinned SHA-256
from [Firebase's emulator manifest](https://github.com/firebase/firebase-tools/blob/master/src/emulator/downloadableEmulatorInfo.json)
and caches it under `apps/web/node_modules/.cache/firestore-emulator`. Subsequent
runs reuse the verified binary and need no network download. No dependencies are
added. The runner starts just Firestore on a dynamically allocated loopback port,
waits for its readiness, runs the separate Vitest config and stops the Java process
on success, failure or interrupt. It never connects to an existing emulator or
imports/exports any database. Data is in memory and discarded on emulator shutdown.
Failure logs remain at the temporary `emulator.log` path printed by the runner.

For an 8 GB MacBook, the Java heap is capped at 512 MiB (initial 64 MiB, two active
processors), Node worker heaps at 512 MiB, and Vitest uses a single worker and
sequential test files. Concurrent cases use only two or three SDK operations.
These are heap limits, not a guarantee of total RSS. Java was downloaded to `/tmp`
for local verification; no system Java installation was changed.

### Production protection and isolation

- The runner passes a minimal child environment, discarding inherited Firebase,
  credential and proxy configuration. It does not load `.env.local`.
- The only allowed project is `demo-oi-boy-learning-plan`, with no live resources
  ([Firebase demo project guidance](https://firebase.google.com/docs/emulator-suite/connect_firestore)).
- Each run gets a random `learning-plan-test-<24 hex digits>` named database and
  each case gets unique user IDs. Neither `(default)` nor an existing test database
  is reused. No database clearing endpoint is used.
- The config/setup validate project, database and a literal `127.0.0.1:<port>`
  emulator host **before any SDK client exists**. Missing/nonlocal hosts, real
  project IDs or cloud credential/Firebase settings throw immediately.
- SDK clients explicitly set that demo project, named database, loopback host and
  `ssl: false`. There is no cloud fallback or production Firebase initializer;
  importing the application's ADC initializer from this suite throws. SDK emulator
  mode uses the emulator's owner token, not cloud authentication.
- `npm test` excludes `integration/**`; directly running the emulator config without
  its safe environment fails instead of skipping tests or defaulting to cloud.

### Coverage and results

The suite has **29 passing cases** (16 real repository/transaction cases and 13
environment guard cases), separate from the 230 unit tests. It verifies:

| Scenario | Evidence |
| --- | --- |
| Concurrent initial and same-revision saves | Two real clients read the same revision through a barrier; one saves, the other reports `PlanRevisionConflictError`; callback count proves actual SDK retries after emulator contention |
| Concurrent daily generation | All callers return the same persisted assignment; one daily document and real server Timestamp |
| Concurrent stale-empty regeneration | One winning replacement; completing lessons or editing settings cannot change its assigned list or document update time |
| All-empty per-course day | Content changes alone do not refill it; a new settings revision permits generation |
| Settings/Progress writes during generation | A coordinated real batch overlaps a transaction that has already read settings/Progress; the day reflects a consistent old or new snapshot, never mixed state, and later requests preserve it |
| Invalid stored settings/days/Progress | Reads/generation fail; corrupt documents and stale empty snapshots retain their data/update time; no partial daily document is created |
| User isolation | Different users keep independent plans, Progress and assignments in the same test database |
| Rollback/serialization | Failed transaction leaves no pending write; real Firestore Timestamps round-trip and stored documents contain expected fields |
| Production guard | Missing/remote emulator host, non-demo project, default database and credential settings are rejected before SDK construction |

Only the `server-only` import marker is stubbed. Transaction methods are observed
and gated for controlled interleavings but delegate to the real SDK/emulator;
no synthetic conflict errors or mocked Firestore storage are used. Catalog fixtures
exist only in tests. The suite exercises the repository boundary, not a live
WordPress server or a Firebase Auth session. Existing unit tests cover application
session enforcement and service orchestration.

The existing GitHub Actions web job installs Java 21 and runs the same Makefile
target after its normal checks. This adds no cloud database or other infrastructure.
Emulator results do not establish production IAM, index or client-rule correctness:
the Admin SDK uses IAM and bypasses Firestore client security rules.
