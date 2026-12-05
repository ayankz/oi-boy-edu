# Frontend and server architecture

AYA-110 adopts the approved Phase 1 review incrementally, preserving the existing routes,
UI, local React state, authentication, WordPress content and Firestore progress. The
migration adds no runtime dependencies, external services or infrastructure.

## Ownership

```text
apps/web/src/
  app/                           Next.js routing and application composition
  _pages/
    dashboard/                   Dashboard Server Component
    login/                       Login page and its presentation styles
    course-catalog/              Catalog query composition, cards, search and filters
    course-details/              Course overview and module lesson-list page
    lesson/                      Lesson explanation workspace
    studio/                      Practice/Quiz page composition and bound Server Actions
  widgets/
    application-shell/           Header, rail, account menu and header search
    learning-studio/             Existing Studio layout, Practice, Quiz and question controls
  features/
    authentication/              Browser Firebase initialization, sign-in and logout UI
    start-lesson/                Reused lesson-visit lifecycle
  entities/
    learning-content/            Curriculum/exercise contracts, schemas and pure grading
    learning-progress/           Progress contract and pure status/count/index helpers
  shared/ui/                     Domain-independent primitives and HTML rendering
  server/
    auth/                        Session guards, HTTP cookie policy and auth handlers
    firebase/                    Firebase Admin initialization
    wordpress/                   HTTP transport, WordPress wire schemas and parent checks
    learning/                    Learning use cases, projections and Firestore repository
    health/                      Health endpoint implementations
```

`app` retains layouts, route groups, loading/error/not-found boundaries, runtime
exports, global design tokens, fonts and metadata assets. Page and HTTP route entry
points delegate to their owners. There is no second routing tree named `pages`, nor
an empty `_app` layer. `_pages` is the FSD Pages layer; `server` is a backend boundary,
not an additional frontend FSD layer.

The module URL remains `/courses/[courseSlug]/[moduleSlug]`. Its page is a small,
server-rendered curriculum list with no independent state or reusable feature, so
`course-details` owns both course and module views. A separate `module-details`
slice would add a directory and API without a useful ownership boundary. Reconsider
only if module-specific behavior develops independently.

Course, module, lesson and exercise contracts remain one cohesive `learning-content`
entity slice. Splitting each into a separate entity now would create sibling imports.
WordPress-specific wire validation/transformation stays in `server/wordpress`.
The progress contract describes the timestamp capability consumers already use
(`toMillis`); Firestore still returns its existing Timestamp objects, with no new
conversion or document validation.

## Dependencies and public APIs

Frontend imports point downward:

```text
app → _pages → widgets → features → entities → shared
```

Layers can be skipped. Different slices on the same layer do not import one another.
`app` and `shared` have no business slices. `ui`, `model` and `api` segments are
created only where existing responsibilities justify them; there are no empty
folders or generic service/store abstractions.

Use explicit public exports across a slice/Shared-segment boundary:

```ts
// Allowed from a page or widget:
import { Quiz } from "@/widgets/learning-studio";
import { lessonStatus } from "@/entities/learning-progress";
import { PaperCard } from "@/shared/ui";

// Server page composition only:
import { WordPressTitle } from "@/shared/ui/index.server";
import { getCourseLesson } from "@/server/wordpress/course-content";

// Inside learning-studio, import directly instead of through its own index:
import { ExerciseQuestion } from "./exercise-question";
```

Do not import `@/widgets/learning-studio/ui/quiz` from another slice, import another
feature from a feature, or import a parent layer. Use composition in the owning page
or widget instead. Public APIs list exports explicitly; there are no wildcard
barrels. Keep server-only exports out of client-consumable APIs. Small slice APIs
provide ownership boundaries without a project-wide barrel.

Server services can depend on other server modules, pure entities and non-UI Shared
segments. They cannot import pages, widgets, features or UI. Their direct module
paths are intentional: backend services do not need frontend-style facade layers.
Firebase Admin and WordPress transport stay on the server. Browser Firebase belongs
to the authentication feature.

`server-only` guards protect backend entry points; `client-only` protects Firebase
browser initialization. Server page composition and HTTP adapters can call backend
services. Lower frontend layers receive data and bound Server Action functions.
No Client Component imports `server` or an `index.server` API. Existing Client
Component boundaries and local attempt state are preserved.

Server Actions authenticate at execution through the existing progress service and
repository. Grading still reloads the canonical lesson, accepts answers rather than
a client score, and applies the same 80% completion rule. The repository retains the
existing per-user collection selection, transaction behavior, query batching and
document casts. Session-cookie origin, revocation and HTTP-only policies are unchanged.

`server/learning/course-projections.ts` shares course-entry assembly and timestamp
ordering. Pages retain their original eligibility/fallback policies, empty states
and unavailable-progress handling. Transport queries and caching are unchanged.

## Enforcement and tests

`npm run lint` includes the local `architecture/boundaries` rule in
`apps/web/eslint/architecture.mjs`. It resolves both `@/` and relative literal imports,
including re-exports, dynamic imports, type imports and CommonJS `require`, to check
layer direction, sibling-slice isolation, public APIs and server/provider boundaries.
Tests may import internals to verify behavior; ordinary lint rules still apply to them.
The rule has regression tests for valid dependencies and forbidden bypasses. It adds
no dependencies. Nonliteral module paths and the transitive client graph remain the
responsibility of code review and Next.js build-time guards.

Existing behavioral tests moved with their owners. Route tests still import actual
router entry points and verify authentication, canonical parent relationships, content,
resume policies and mutation bindings. Vitest resolves the same `@/` alias as Next.js.
The content-import script consumes the public content-schema API.

Playwright runs actual pages in a disposable copy. Only that copy receives test
authentication, content and progress adapters at their new server locations. No
production WordPress or Firestore dependency is introduced. Full-flow navigation,
Practice and Quiz checks cover desktop, tablet and mobile. Existing approved-PNG
comparisons must not be replaced with candidate screenshots to make them pass.

## Adding a capability

1. Keep route-only composition in `app`; put page-owned presentation/state in its
   existing `_pages` slice. A new route does not automatically require a new slice.
2. Add a feature for a distinct user action reused outside one page. Promote a
   composed UI block to a widget when it has meaningful independent responsibility.
3. Put pure learning contracts/rules in the owning entity, without SDK or UI imports.
   Keep provider I/O and cross-domain backend orchestration in `server`.
4. Add only the public exports consumers need, then run lint/typecheck/tests/build
   and the relevant fixture browser flows. UI changes also require the root design
   workflow and human visual acceptance.

For AYA-109, page/feature-owned UI strings now have explicit owners. Choose i18n
configuration when implementing that issue; do not move educational content or
exercise answers into UI translation catalogs.

## Deliberately deferred

- Quiz answer-key exposure before submission: unchanged and tracked separately.
- WordPress collection filtering, response size and pagination optimization: unchanged.
- Firestore document validation/migration: unchanged; existing casts are preserved.
- Accessibility/performance findings from Phase 1 require separate scoped fixes.
- Approved visual baselines and mandatory Linux browser CI remain pending. No new
  screenshot in this migration is an approved baseline.
- The default Turbopack build reproduces the existing local worker-port `EPERM`;
  Webpack production-build results are reported separately, without changing the
  repository's build command or hiding the failure.

See [AYA-110 verification](aya-110/README.md) for checks, screenshot evidence and
environment limitations.

## References

- [AYA-110](https://linear.app/ayan87/issue/AYA-110)
- [FSD layers](https://feature-sliced.design/docs/reference/layers)
- [FSD slices and segments](https://feature-sliced.design/docs/reference/slices-segments)
- [FSD public APIs](https://feature-sliced.design/docs/reference/public-api)
- [FSD with Next.js](https://feature-sliced.design/docs/guides/tech/with-nextjs)

This project intentionally retains `src/app` for Next.js composition and uses
`_pages` for extracted page ownership. It does not move the router to the repository
root just to match an example layout.
