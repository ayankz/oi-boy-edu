# AYA-110 migration verification

Phase 1 was approved in the development conversation before these changes. Phase 2
migrates ownership and imports while preserving the UI and behavior. It excludes
the Quiz answer-key security change, WordPress performance work and Firestore
document validation. No infrastructure, dependencies, content or design tokens changed.

## Review sequence

1. Domain/shared UI/authentication/server boundaries; remove the unused legacy
   `LessonExercises` implementation after confirming it has no production callers.
2. Route/page composition, public APIs, shared projections, lint enforcement and
   full-flow browser coverage. Module details stays in the course-details slice.
3. Architecture documentation and review evidence.

See [architecture and examples](../architecture.md) for final ownership, dependency
rules, server boundaries, how to add a capability and deliberately deferred debt.

## Quality checks

Environment: macOS, Node 24.21.0, installed repository dependencies, Chromium from
the existing Playwright installation. Checks use the same Next.js 16.4.6 version.

| Check | Result |
| --- | --- |
| `npm run lint` | Pass, including architecture boundaries |
| `npm run typecheck` | Pass |
| `npm test` | 137 tests pass in 13 files: the original 116 plus 21 boundary-rule checks |
| `npm run build` | Fails on the existing Turbopack worker-port `EPERM`, including escalated retry |
| `npm run build -- --webpack` | Pass; original routes and runtime behavior retained |
| Full existing browser suite plus new navigation coverage | 12 pass; 9 fail solely because approved baselines are missing |
| Before/after screenshot comparison | 24/24 pass at Playwright's standard threshold 0.2, with `maxDiffPixels: 0` |
| Geometry, page errors and overflow | Identical before/after; no page exceptions or horizontal overflow on the 24 captures |
| `git diff --check` | Pass |

The default build failure is recorded separately from the successful Webpack
production build. The build command and configuration were not changed to conceal
the existing environment limitation. GitHub CI results must be checked on the PR.

## Browser coverage and isolation

All browser runs use the existing disposable application copy and fixture adapters.
No production WordPress or Firestore services are used. Adapter replacement paths
were updated to the new server directories. A missing `getLessonsByModuleId` fixture
export was supplied so the preserved module page can participate in browser tests.

The new Learning Flow check exercises guest redirection, the authenticated dashboard,
account-menu dismissal, mobile navigation, catalog search and filtering, course
selection, module/lesson links, Practice and Quiz navigation. It waits for each soft
navigation before acting on the next screen. Existing Studio tests cover all five
exercise types, hints, retained answers/order, delayed Quiz feedback, disabled saving,
submission failure/retry, results, restart, empty lessons and legacy Quiz links.

The fixture replaces backend persistence/authentication; browser success is not
evidence of production Firebase integration. Existing unit tests continue to verify
server authentication, canonical lesson selection, grading and transaction behavior.

## Before/after visual evidence

Captured the original implementation before production edits and the migrated
implementation with the same fixture data, browser, fonts, image loading, disabled
animations and viewport sizes: 1440×1024, 768×1024 and 390×844. The capture waits for
fonts and image decoding. The external YouTube frame is blocked in both runs to
avoid nondeterministic third-party video content; its container geometry is retained.

Screens: login, dashboard, catalog, course, module, lesson, Practice and Quiz, at all
three sizes. Twenty PNG pairs are byte-identical. Four have small raster differences
(at most 178 raw pixels per image); all pass the existing Playwright image comparator
at threshold 0.2 with zero differing pixels permitted. This is preservation evidence,
not approval of new baseline PNGs or a new design acceptance decision.

Representative review pairs:

| Screen | Before migration | After migration |
| --- | --- | --- |
| Catalog, desktop | [Before](before-catalog-desktop.png) | [After](after-catalog-desktop.png) |
| Quiz, tablet | [Before](before-quiz-tablet.png) | [After](after-quiz-tablet.png) |
| Course, mobile | [Before](before-course-mobile.png) | [After](after-course-mobile.png) |

[Comparison hashes and results](visual-comparison.json) cover all 24 pairs.
[Browser measurements](browser-verification.json) record main/heading/body geometry,
computed typography and colors, overflow and page errors. No stylesheet declarations,
JSX presentation, font files or image sources were redesigned; moved stylesheet font
URLs were adjusted to point to the same assets.

## Design and environment limitations

- Playwright MCP navigation failed with `Browser is already in use ... use --isolated`.
  The occupied profile was left alone; inspection used isolated Playwright sessions.
- Stitch returned exact approved Quiz desktop/mobile HTML, but empty screenshot
  resources. The design-system node from root `DESIGN.md` returned not found. No
  unavailable reference was substituted or new design rule invented. Previous
  [AYA-106 reference evidence](../aya-106/README.md) remains applicable.
- Existing login/catalog/course-overview comparisons have no approved PNG baselines.
  Their expected failures are retained. No candidates were promoted or overwritten.
- Studio screenshots are captured by existing tests, but their approved regression
  baselines are still pending. Fresh human visual acceptance is not claimed.
- The existing skyline-image LCP warning remains. Quiz tests intentionally simulate
  a failed submission; that HTTP error is expected. No unrelated performance fix is
  included.

## Final full browser run

`VISUAL_PORT=3116 make test-visual` finished with 12 passing checks and nine failures
in 1.3 minutes. The three Learning Flow checks and nine Practice/Quiz checks pass.
All nine failures are the existing missing-approved-baseline checks for login,
catalog and course overview at the three sizes. The suite exits nonzero for these
failures; no test was skipped or relaxed to hide them. Failure screenshots and
contexts remain in local `apps/web/test-results` and `apps/web/playwright-report`.
