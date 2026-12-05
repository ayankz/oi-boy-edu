# AYA-106 visual review

These screenshots are **unapproved review candidates**, not visual regression baselines.

Quiz now opens at `/studio/[courseSlug]/[moduleSlug]/[lessonSlug]/quiz` from the lesson's Quiz link. Legacy `?stage=quiz` links redirect there. It reuses the Learning Studio layout and the five Practice exercise controls, extracted into `exercise-question.tsx`. Previous/next and the desktop question map retain answers and word ordering. Submission requires an answer to every question; saving disables interaction, and failures retain the attempt for retry. Hints and correctness appear only in the final review. The existing authenticated server grading, Firestore persistence and 80% completion rule remain unchanged.

## References and comparison

Read root `DESIGN.md` and AYA-106, AYA-105 and AYA-91. Retrieved the exact four approved nodes from Stitch project `17117729013776340174`:

- Quiz desktop: `node_7750112189883093444`.
- Quiz mobile: `node_12643901616932188782`.
- Shared desktop: `node_7512162534714101783`.
- Shared mobile: `node_7752884714750199066`.

Stitch supplied HTML/CSS and embedded assets but no screenshot files. `reference-*.png` are local Chromium renders of that exact HTML, including the desktop results interaction; they are not original exported Stitch screenshots. The desktop node reports 1280px despite its 1440px label; the reference here is rendered at the required 1440px viewport. The mobile node reports 884px height; it is rendered here at the required 844px height. Contrary to the issue's description, the retrieved mobile HTML has no results section. Mobile results adapt the desktop results composition and need human visual acceptance. No separate tablet reference was specified in the issue.

| Viewport | Quiz reference render | App question | App save failure | App results |
| --- | --- | --- | --- | --- |
| 1440 × 1024 | [Reference](reference-desktop.png) | [Question](desktop-quiz-question.png) | [Retry](desktop-quiz-save-error.png) | [Results](desktop-quiz-results.png) |
| 768 × 1024 | Responsive adaptation | [Question](tablet-quiz-question.png) | [Retry](tablet-quiz-save-error.png) | [Results](tablet-quiz-results.png) |
| 390 × 844 | [Reference](reference-mobile.png) | [Question](mobile-quiz-question.png) | [Retry](mobile-quiz-save-error.png) | [Results](mobile-quiz-results.png) |

Additional references: [desktop results](reference-desktop-results.png), [shared desktop](reference-shared-desktop.png), [shared mobile](reference-shared-mobile.png).

The comparison preserves paper/charcoal texture, poster hierarchy, torn edge on desktop, orange selection, outlined cards, two-column desktop answers, stacked mobile answers and responsive results with the existing trophy asset. Question length, count and option count follow the lesson rather than the illustrative 20-question reference. The fixture intentionally answers one of five questions incorrectly to show a genuine 80% result and mistake review.

Deliberate adaptations for scope and existing behavior:

- No timer, flags, fabricated XP, next-unit unlock or Continue to Unit 3 control; those have no existing supported behavior.
- Keep restart, full answer review and the server-returned percentage. No inferred score count or shortened WordPress explanations.
- The shared Studio header retains its counter before the progress track; its sidebar/grid proportions follow the existing layout. Mobile exit and navigation targets are at least 44px tall.
- Full lesson context may wrap; there is no substitution with the illustrative Unit 2 title. Submit remains visible and disabled until all questions are answered.

## Verification

- `npm run lint`, `npm run typecheck`: pass.
- `npm run test`: 116 tests pass, including the dedicated Quiz page's server mutation binding and submission failure propagation.
- `VISUAL_PORT=3102 npm run test:visual -- quiz.visual.ts practice.visual.ts`: 9 checks pass at desktop, tablet and mobile. Exercises all five question types, keyboard radio selection, previous/next answer retention, word tray retention, no hints or immediate feedback, disabled submission, saving state, retry after simulated HTTP 503, final review, restart, empty lessons, legacy redirect and return to lesson.
- Full visual suite was run: the nine existing login/catalog/course-overview comparisons fail because approved baselines are absent. Baselines were not created or replaced. The final targeted Quiz/Practice rerun passes after fixing missing local icon glyphs that the overflow check caught.
- `npm run build -- --webpack`: pass. Default Turbopack build fails on this machine while binding a worker port (`Operation not permitted`), including the escalated retry.
- Screenshots wait for fonts and visible images, disable animations and capture full pages. Horizontal overflow assertions pass in question, failure and results states at all three sizes.
- [Computed styles, bounding boxes and browser errors](browser-verification.json) confirm warm paper `#F4EFEA`, charcoal `#1D1B19`, bright cards `#FEF8F4`, outline `#CBC5C2`, Permanent Marker and Recursive, desktop question 32/38 and mobile 20/26 typography, and no shadows/backdrop filters on inspected elements. Source Code Pro is used for the counters/maps. The local three-icon Material Symbols subset fixes missing glyphs without changing existing shell assets.
- Browser console contains only the deliberately simulated HTTP 503; there are no page exceptions. The lesson shell also emits its existing skyline image LCP warning.
- Playwright MCP navigation and close both failed with “Browser is already in use … use --isolated”. Browser inspection used Playwright Test instead. Mandatory MCP inspection remains outstanding.

No production WordPress or Firestore services were used by browser tests. Fixture adapters are applied only in the existing disposable test-app copy. Production authentication, grading and infrastructure were not changed. Human visual acceptance and approved regression baselines remain pending; do not merge based on these screenshots alone.
