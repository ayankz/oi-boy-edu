# Oi-Boy Academy design system

This consolidates the approved sources in [AYA-98](https://linear.app/ayan87/issue/AYA-98/design-system-and-shared-application-shell): the [technical specification](https://linear.app/ayan87/document/oi-boy-academy-technical-design-system-specification-63d0f31060b7), [implementation spec](https://linear.app/ayan87/document/oi-boy-academy-design-system-and-implementation-spec-codex-handoff-2e69ff9f3dfc), and [component guide](https://linear.app/ayan87/document/oi-boy-academy-reusable-component-system-codex-extraction-guide-7ae1d7f92762). The issue explicitly resolves the four surface tokens below and limits implementation scope; design examples do not authorize new routes, authentication methods, or changes to learning mechanics.

## Identity and principles

An independent English-learning platform with the character of a contemporary street-art studio and editorial print shop: warm archival paper, charcoal stencil blocks, burnt-orange brush strokes, a handwritten logo, monochrome stencil art and torn-paper collage. Use strong figure-ground contrast and keep decoration separate from functional controls. Copy is encouraging, creative and plain-spoken; use Title Case for navigation, course titles and actions, sentence case for subtitles and search placeholders. Use tabular numerals for percentages and unit numbers.

## Colour tokens

Brand: `brand-orange` #E27122; `charcoal` #1D1B19; `charcoal-soft` #262422; `paper-warm` #F4EFEA; `plum-muted` #8C6C91; `ochre` #DBA13A.

| Light semantic token | Value | Light semantic token | Value |
|---|---|---|---|
| primary | #974400 | on-primary | #FFFFFF |
| primary-container | #BD5700 | on-primary-container | #FFFBFF |
| secondary | #725478 | on-secondary | #FFFFFF |
| secondary-container | #F9D4FE | on-secondary-container | #412747 |
| tertiary | #7C5400 | on-tertiary | #FFFFFF |
| tertiary-container | #BD8721 | on-tertiary-container | #1D1B19 |
| error | #BA1A1A | on-error | #FFFFFF |
| background | #F4EFEA | on-background | #1D1B19 |
| surface | #F6F0EC | surface-dim | #DFD9D5 |
| surface-bright | #FEF8F4 | surface-container-lowest | #FEF8F4 |
| surface-container-low | #F3EDE9 | surface-container | #EDE7E3 |
| surface-container-high | #E7E1DE | surface-container-highest | #DFD9D5 |
| on-surface | #1D1B19 | surface-variant | #E7E1DE |
| on-surface-variant | #494644 | outline | #7A7674 |
| outline-variant | #CBC5C2 | inverse-surface | #1D1B19 |
| inverse-on-surface | #F6F0EC | inverse-primary | #FF8D43 |

Use primary for orange text on light paper, primary-container for CTAs and active navigation, and brand-orange for dark surfaces, progress and decorative strokes. Never use brand-orange as text on light paper. Cards, inputs and badges over imagery use opaque surface-bright. The Stitch system's descriptive prose calls surface #FEF8F4 and surface-container #F3EDE9, but its token table and AYA-98 specify the distinct values above.

## Typography

The English typography reference is `main` immediately before PR #28, commit
`053305379b0f236efb5c1d01439d06a923a4c5b4`. Restore its font roles, sizes, weights,
line heights, colors, emphasis and responsive text formatting. The latest AYA-109
instruction supersedes the earlier proposal to use Golos Text for every locale.

| Role | English (`en`) | Russian / Kazakh (`ru`, `kk`) |
|---|---|---|
| Logo and Sidebar LEARN / GROW / CREATE | Permanent Marker 400 | Permanent Marker 400 |
| Display / expressive headings | Permanent Marker 400 | Golos Text 600–700 |
| Interface, titles, buttons and navigation | Recursive 400/600/700, as in the reference | Golos Text 400/600/700 |
| Practice / Quiz exercises | Nunito Sans 400/600/700 | Golos Text 400/600/700, question tokens 600 |
| Dashboard body, course/lesson titles, inputs and retained plan editor (AYA-113) | Nunito Sans 400/600/700 | Golos Text 400/600/700 |
| Monospaced text, codes and tabular figures | Source Code Pro 500/600 | Source Code Pro 500/600 |

Values below are size / line height / weight / letter spacing, in pixels. All
sizes, line heights, letter spacing and colors match the English reference. Only
font families and selected heading/question weights vary by locale.

| Token | Size / line height | EN weight | RU/KK weight | Letter spacing |
|---|---|---|---|---|
| display-lg | 48 / 54 | 400 | 700 | -0.5 |
| display-lg-mobile | 30 / 36 | 400 | 700 | -0.25 |
| headline-lg | 32 / 38 | 400 | 600 | 0 |
| headline-md | 24 / 30 | 400 | 600 | 0 |
| headline-sm | 20 / 26 | 400 | 600 | 0 |
| title-lg | 20 / 28 | 700 | 700 | -0.2 |
| title-md | 16 / 22 | 700 | 700 | 0 |
| body-lg | 16 / 24 | 400 | 400 | 0 |
| body-md | 14 / 20 | 400 | 400 | 0 |
| label-lg | 14 / 20 | 600 | 600 | 0.1 |
| label-md | 12 / 16 | 600 | 600 | 0.2 |
| label-sm | 11 / 16 | 600 | 600 | 0.4 |
| exercise-instruction | 20 / 28 | 600 | 600 | 0 |
| exercise-instruction-mobile | 16 / 24 | 600 | 600 | 0 |
| exercise-question | 36 / 44 | 700 | 600 | 0 |
| exercise-question-mobile | 24 / 32 | 700 | 600 | 0 |
| Sidebar brand slogan | 20 / 26 | 400 | 400 | 0 |

Font families are selected centrally in `globals.css` through CSS variables and
`html[lang]`, never through locale conditions in React components. The root layout
loads Permanent Marker 400, Recursive 400/600/700, Nunito Sans 400/600/700, Golos Text
400/600/700 and Source Code Pro 500/600 once with `next/font/google`. Next.js serves
the resulting font files locally. Golos Text is not preloaded for the English UI.
Golos Text and Source Code Pro include Latin, Cyrillic and Cyrillic Extended; the
inspected upstream cmap tables contain all Әә Ғғ Ққ Ңң Өө Ұұ Үү Һһ Іі.

Loader variables are `--oi-marker`, `--oi-recursive`, `--oi-nunito`, `--oi-golos`,
and `--oi-mono`. Semantic variables `--oi-display`, `--oi-body` and `--oi-exercise`
map to Permanent Marker / Recursive / Nunito Sans for `html[lang="en"]`, and Golos
Text for `html[lang="ru"]` / `html[lang="kk"]`. The existing Tailwind family tokens
read these semantic variables. `--oi-logo` always maps to Permanent Marker through
`font-logo font-normal`, independently of locale. Monospaced text always retains
Source Code Pro. Heading/question weight variables follow the table above.

AYA-113's Dashboard family rules are retained in the central stylesheet, using
these same semantic variables: the body/title/label families use `--oi-exercise`,
expressive headings use `--oi-display`, and monospaced text uses `--oi-mono`.
Dashboard's page stylesheet contains layout rules only. Do not reintroduce
component-level language checks or page-specific hardcoded font families.

The Sidebar slogan is fixed English brand copy in every locale. Render LEARN,
GROW and CREATE on three lines with `lang="en"`, outside translation dictionaries.
Retain its existing placement, 24px horizontal padding, 12px bottom padding,
inherited inverse-on-surface color, Permanent Marker 400, 20px size and 26px line
height. The logo also stays in English and Permanent Marker for all locales.

All five exercise types in both Practice and Quiz use the existing shared
`ExerciseQuestion` widget and tokens. Use compact sizes below `lg` (1024px),
including tablet, and desktop sizes from `lg`, matching the Studio breakpoint.
Inline answer fields and error-correction words inherit the question typography.
Preserve authored capitalization; do not apply uppercase transforms or display
fonts to educational questions. Retain the existing instruction/question colors,
answer colors, orange blank borders, backgrounds, textures and decoration.

Preserve the English reference's wrapping and responsive emphasis, including
orange/underlined Courses in All Courses, the desktop-only Courses filter suffix,
Complete on course cards, and the compact mobile Curriculum label. These are
represented as whole translated messages with the existing safe accent marker;
font selection remains exclusively in CSS. Longer RU/KK headings may wrap through
locale-scoped rules. Do not rewrite WordPress content or alter learning mechanics
to fit text. No screenshot/browser verification is implied by source comparison.

## Spacing, dimensions and shape

Spacing: gutter-xs 4px, gutter-sm 8px, gutter-md 16px, gutter-lg 24px, gutter-xl 32px, section 40px, page-margin 24px. Standard cards use 24px padding; large posters use 32px. The desktop rail is 240px wide and at least viewport height; content max-width is 1200px. Primary and secondary buttons use 10px vertical and 20px horizontal padding, with 40–44px minimum height. Header avatar: 36px. Desktop circular icon buttons: 40px; mobile: 32–36px. Option letter badges: 36px desktop, 32px mobile.

Radii: none 0, sm 4px, default 8px, md 10px, lg 12px, full 9999px. Light cards have a 1px solid #CBC5C2 border; dark outlines use 1px #262422 or #7A7674. Answer tiles use 2px #CBC5C2 by default, #BD5700 selected and #BA1A1A for errors. Inline blanks use a 4px orange or error bottom border. Depth comes from tonal contrast, outlines and texture; no box shadows.

## Texture, decoration and icons

The documented texture gradients are permitted; decorative gradients are not. Torn-paper SVG edges, crowns, underlines, spray textures and stencil illustrations are decorative accents. The documented texture recipes are:

```css
.paper-speckle {
  background-image: radial-gradient(rgba(29, 27, 25, 0.05) 1px, transparent 0),
    radial-gradient(rgba(226, 113, 34, 0.04) 1px, transparent 0);
  background-size: 14px 14px, 29px 29px;
  background-position: 0 0, 7px 7px;
}
.charcoal-speckle {
  background-image: radial-gradient(rgba(246, 240, 236, 0.055) 1px, transparent 0);
  background-size: 16px 16px;
}
```

Use Material Symbols Outlined, 1em, with variable weight 100–700 and FILL 0–1. Small button, search and navigation icons are 16–20px; medium card and error icons are 20–24px. Decorative icons are hidden from assistive technology; icon-only controls need accessible names.

## Shared shell and responsive layout

The desktop reference at 1440px uses a fixed charcoal rail, a fluid 1200px maximum canvas with 32px padding, and a 12-column dashboard grid: 8+4 columns on the first row and 5+7 on the second. Tablet reference at 768px uses compact or collapsible navigation, 24px page margins and a one- or two-column layout; the Stitch system describes 20px grid gutters. Mobile reference at 390px uses a sticky dark header, menu drawer, compact profile avatar, 16px page margins and vertical gaps, and a single-column flow. The dashboard can use horizontal-scroll or stacked poster cards.

The latest approved AYA-113 Dashboard supersedes the original grid and earlier plan
UI: use 8+4 columns from 1024px, with compact Continue Learning above My Courses in
the main column and Learning Progress in the secondary column. Below 1024px, stack
that main content followed by Learning Progress. Use natural card heights and start
alignment; never stretch cards to fill empty space. Keep 32/24/16px page gutters.
Continue Learning shows one resumable lesson, brief course/module context and one
working link, without large artwork, synopsis, estimated duration or statistics.
My Courses includes all started published courses, including completed courses.
Each has its own progress ring: completed lessons use green #2F7D32, in-progress
lessons use brand-orange, and unstarted lessons use outline-variant gray. The center
shows the completed percentage; show 100% only when every currently published
lesson is completed, and no percentage when there are no published lessons. Keep
text labels/counts alongside colors. Explore Courses is a plain text link without
an icon. Do not show Learning Plan, its editor, daily goals or the week calendar on
Dashboard. The server Learning Plan Engine and saved records remain untouched;
Dashboard reads only the published catalog and user Progress.

For users with a successfully loaded empty Progress collection, show Welcome and
Available Courses immediately below it across the full content width, reusing the
Course Catalog cards. Hide the returning-user panels and Explore Courses link; do
not select a course automatically. Any existing Progress switches to Welcome back
and the 8+4 Dashboard above. A failed Progress read is an error, never the new-user
state. The orange ring segment is labeled In progress.

Reference widths are not media-query thresholds: the technical specification identifies mobile base below 640px, `md` at 768px, `lg` at 1024px and `xl` at 1280px. The reference navigation includes Dashboard, Courses, Practice, Progress and Profile; AYA-98 does not authorize creating the latter three routes. Focused learning views illustrate a dark top header and 8+4 workspace; their product mechanics require separate approval under the issue's scope guard.

Learning Studio uses one shared `StudioWorkspace` grid (2:1 columns at `lg`, stacked below `lg`) and `StudioSidebar` paper card (surface-bright, outline-variant border, standard radius and padding). The latest layout review replaces the Practice guide and spray-can image block with Hint and the primary action: Check answer, then Next question or Finish practice after checking. These controls remain inside the exercise form and stack below the exercise and feedback on tablet/mobile; there is only one copy of each control. Practice empty/completed states show no exercise sidebar. Quiz retains its desktop question navigator and pass target, existing mobile navigation actions, and full-width results/empty states. This review supersedes the original Stitch Practice guide/image composition and Quiz instruction/question colors; preserve all other Studio decoration and assets.

## Reusable components and states

- **Buttons:** primary uses primary-container/on-primary-container; hover primary; active scale(0.95). Secondary is transparent with a 1px on-surface border and surface-container hover; dark secondary uses outline/inverse-on-surface and charcoal-soft hover. Disabled uses surface-container-highest, outline text, 0.7 opacity and not-allowed cursor. Primary focus is 2px #E27122 with 2px offset. Circular icon buttons use surface-bright, on-surface border and inverse colours on hover.
- **Search:** surface-bright, 1px outline-variant border, 10px radius, 12px horizontal / 8px vertical padding; focus-within border on-surface. The UI Kit example instead shows surface-container-low; this remains a source discrepancy.
- **Paper card:** surface-bright, 1px outline-variant border, 12px radius, 24px padding. **Stencil poster:** inverse-surface/inverse-on-surface, charcoal speckle, 12px radius, 32px padding, charcoal-soft border and torn-edge accent.
- **Option tile:** surface-bright with 2px outline-variant; hover border on-surface; selected surface-container with primary-container border; wrong surface-container-low with error border. **Word chip:** available surface-container-low/on-surface border; placed primary-container/on-primary-container; used surface-dim/outline with strikethrough. **Error word:** charcoal-soft with outline border, brand-orange hover border; selected wrong uses error/on-error.
- **Inline blank:** charcoal-soft, inverse-on-surface text, 4px brand-orange bottom border, switching to error on failure. **Mode toggle:** charcoal-soft, outline border; active primary-container/on-primary-container; inactive surface-dim.
- **Practice explanation card:** surface-bright, 2px error border, 12px radius and 24px padding, with error heading, explanation, surface-container-low pattern and action. The reference displays it for incorrect practice answers, not during a quiz; AYA-98 does not authorize changing existing practice or quiz mechanics.

State changes: 120ms ease-out; surface entry: 220ms cubic-bezier(0.2, 0, 0, 1); exit: 150ms cubic-bezier(0.3, 0, 1, 1); all with 0ms delay.

## Accessibility and prohibited patterns

Maintain keyboard focus and contrast, accessible names for icon-only controls, mobile navigation and 44px+ mobile touch targets. The component-size examples above include smaller visible controls; preserve usable touch targets. No glassmorphism or backdrop blur, soft drop shadows, decorative gradients, corporate blue/indigo palette, pure-white page background, overly bubbly pill-shaped cards, or translucent paper badges over imagery. Do not use brand-orange text on light paper. Preserve the documented texture gradients.

## Approved Stitch references

- [Design System](https://stitch.google.com/projects/17117729013776340174?node-id=node_18226677573170814403)
- [Visual UI Kit](https://stitch.google.com/projects/17117729013776340174?node-id=node_12956726655404418139)
- Dashboard basis (AYA-100): [desktop](https://stitch.google.com/projects/17117729013776340174?node-id=node_7874771580079358697), [tablet](https://stitch.google.com/projects/17117729013776340174?node-id=node_8489067531883642482), [mobile](https://stitch.google.com/projects/17117729013776340174?node-id=node_8977046443094948566). AYA-113's explicitly approved composition and typography revisions above supersede the large poster and demo content in these references. Stitch MCP currently exposes HTML/CSS but no original screenshots for these nodes.
