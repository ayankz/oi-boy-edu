# Oi-Boy Academy engineering instructions

Follow more specific `AGENTS.md` files in affected directories. Use configured MCP servers when relevant. Report unavailable tools, missing references and material conflicts between sources; do not silently resolve consequential contradictions or claim verification that did not occur.

## Architecture and sources

The platform uses Next.js and TypeScript, headless WordPress for educational content, Firestore for user progress and learning data, Google Cloud Run for hosting, n8n for content import and automation, Terraform for infrastructure, GitHub Actions for CI/CD, and Linear for task management. Preserve the architecture unless a change is explicitly approved. Prefer simple, maintainable solutions without unnecessary services or costs.

- `AGENTS.md`: permanent engineering and development instructions.
- `DESIGN.md`: the authoritative design system and visual specification.
- Linear MCP: task requirements, acceptance criteria and approved reference IDs.
- Stitch MCP: approved original screen designs, screenshots, HTML/CSS and visual specifications.
- Playwright MCP: interactive browser inspection and design QA.
- Playwright Test: automated visual regression and layout tests.
- GitHub Actions: automated CI verification.
- WordPress: educational content. Firestore: user progress and learning data.
- Existing codebase: current implementation and conventions.

## Development workflow

Before starting any Linear issue, verify the current Git branch and use the issue's `gitBranchName` provided by Linear. Never implement tasks directly on `main`.

Work on the appropriate feature branch, keep changes scoped to the issue, preserve unrelated user changes and inspect existing code before adding abstractions. Read the complete Linear issue, including acceptance criteria, attachments and related issues, before implementation. Use existing Makefile commands where available; run relevant lint, typecheck, tests and build checks, and review changes before committing. Report completed requirements and blockers. Do not merge pull requests, deploy to production or modify cloud infrastructure without authorization.

Follow least privilege, protect authentication and authorization boundaries, isolate user data and never commit credentials, tokens or secrets. Prefer existing infrastructure, Free Tier and scale-to-zero services; do not provision additional paid resources without approval. Manage infrastructure through existing Terraform configurations.

## Mandatory UI workflow

These rules apply to every UI implementation, redesign, styling change and visual bug fix.

Before implementation, read the root `DESIGN.md` in full and the relevant Linear issue. Retrieve the exact approved Stitch screens by node ID and inspect available screenshots, generated HTML, CSS, component structure and responsive specifications. Identify required components, icons, illustrations, textures and decoration; compare reference structure with existing Next.js components and styles, identify affected pages, potential regressions and missing or incorrect visual elements. Treat Stitch designs as implementation specifications. Equivalent Next.js structure and CSS class names are acceptable; do not silently substitute an unavailable reference or a different design without approval. Report material conflicts rather than inventing design rules.

Follow `DESIGN.md` and approved Stitch layouts; reuse existing tokens and shared components, preserve the visual identity, typography, colours, spacing, keyboard accessibility and responsive behaviour. Avoid unnecessary global CSS and unrelated visual changes.

WordPress defines educational content; Stitch and `DESIGN.md` define presentation. Never rewrite, shorten, remove or hardcode WordPress content to fix layout. Preserve static assets and image sources unless their replacement is explicitly requested. Do not fabricate course data, progress, categories or learning statistics; preserve business logic.

## Design validation

After every UI implementation, redesign or styling fix, use Playwright MCP to inspect the actual running application at desktop 1440×1024, tablet 768×1024 and mobile 390×844. Wait for fonts, images and relevant content. Capture screenshots and compare them with corresponding approved Stitch references. Inspect the rendered DOM, computed CSS, bounding boxes and element geometry; interact with buttons, inputs, menus and accordions and inspect browser console errors.

Check layout and composition, grid and alignment, typography, colours and tokens, spacing and padding, dimensions, image proportions, borders and radii, icons and decoration, responsive behaviour, focus and interactive states, missing or overlapping elements and horizontal overflow. Where appropriate check `document.documentElement.scrollWidth <= window.innerWidth`.

Use `getComputedStyle` and bounding boxes to check critical properties against `DESIGN.md`: designated roles of #F4EFEA, #FEF8F4, #1D1B19, #BD5700, #974400 and #E27122; Permanent Marker, Recursive and Source Code Pro typography, sizes, weights and line heights; spacing and component dimensions; paper and charcoal speckle textures; the crown where specified; and header, sidebar and profile alignment. Check for unapproved shadows, backdrop blur and decorative gradients; gradients used for approved textures are permitted.

Fix avoidable discrepancies and repeat browser verification. Present reference and implementation screenshots and report remaining discrepancies for human approval. A successful build or functional test alone does not establish visual correctness.

## Visual regression testing

Design validation compares implementation against Stitch; visual regression compares it against previously approved application screenshots. Run existing Playwright Test visual regression tests after UI changes. Test actual pages with deterministic fixtures, isolated test authentication and no production WordPress or Firestore dependency. Use Chromium, a consistent browser, font and screenshot environment, disabled animations and full-page screenshots by default. Keep automated assertions limited to important, stable rules.

Generate baseline candidates for new pages and obtain human approval before storing approved PNGs in Git. Preserve expected, actual and diff images on failures. Never automatically overwrite approved baselines to make tests pass. Keep the setup lightweight: avoid duplicate application pages, unnecessary component tests, additional testing frameworks and paid visual testing services.

## Definition of Done and reporting

A UI task is ready for review when the Linear acceptance criteria are addressed; `DESIGN.md` and approved Stitch references have been reviewed; browser verification and responsive screenshots are complete; avoidable discrepancies are fixed; existing visual regression tests pass or intentional differences are documented for approval; relevant lint, typecheck, tests and build checks pass; business logic remains intact; and limitations are reported. Human approval is required for final visual acceptance.

Report implemented changes, modified files, verification and test results, UI screenshots, known limitations and design deviations, and Git and pull request status. Never claim completion solely from generated code or successful compilation.
