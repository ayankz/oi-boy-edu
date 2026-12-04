# Visual regression

The local suite renders actual application pages in a disposable copy using
synthetic course content, an isolated test session and empty test progress. It
does not contact production WordPress or Firestore. It uses Chromium, a fixed
device scale factor, disabled animations and full-page screenshots.

- `make test-visual` compares against approved baselines and fails if one is missing.
- `make test-visual-update` generates **unapproved candidates** in `candidates/`;
  it never updates the approved baseline directory.
- `make test-visual-report` opens the latest local report.
- To compare against candidates before approval, run
  `VISUAL_CANDIDATES=1 npm run test:visual` from `apps/web`.

Review candidates against the approved Stitch references and obtain human
approval before copying them into the corresponding `login.visual.ts-snapshots/`
baseline directory and committing them. Never automatically overwrite baselines.
Expected, actual and diff images are available in the report on comparison failures.

The existing macOS screenshots are unapproved candidates. There are no approved
baselines yet; normal visual comparisons therefore fail until approval. Linux
baseline generation and mandatory CI visual checks are deferred. Screenshot
rendering is platform-dependent, so macOS candidates cannot serve as Linux baselines.
Stitch returned the reference HTML, but did not expose screenshot files through MCP;
the reference screenshot comparison remains outstanding.

Approved Stitch nodes for desktop / tablet / mobile:

- Login: `node_5935951741276793919`, `node_9788190986950090957`, `node_6929425884753201757`.
- Catalog: `node_840107640432422500`, `node_10900592117623840775`, `node_14155669831038734670`.
- Course overview: `node_9041592700409009802`, `node_13683482496962563810`, `node_15338862850821400474`.
