# Technical debt and verification history

Consolidated from AYA-106 and AYA-110 during documentation cleanup. Both issues
are Done; that status does not establish resolution of their deferred work or
visual acceptance. This cleanup did not re-audit runtime behavior or rerun builds
and browser checks. Items below retain their last documented status.

## Outstanding work

- **Quiz answer-key exposure before submission.** AYA-110 explicitly deferred
  this security change. Review data sent to the client separately from server-side
  grading; authenticated canonical grading alone does not prevent answer exposure.
  Current exploitability and any subsequent fix require verification.
- **WordPress performance.** Collection filtering, response size and pagination
  optimization were deferred. Reassess current queries before planning changes.
- **Firestore validation.** Runtime document validation/migration was deferred;
  the migration retained existing document casts and Timestamp behavior.
- **Accessibility and performance.** AYA-110's Phase 1 findings require separate
  scoped follow-up. The retained summary does not enumerate all findings; consult
  the original review before assigning specific defects.
- **Visual regression coverage.** Approved login/catalog/course-overview baselines,
  Studio baselines and mandatory Linux browser CI were pending. The retained
  [visual-test guide](../apps/web/visual-tests/README.md) still documents missing
  approved baselines and deferred Linux CI. Existing candidates are unapproved;
  obtain human approval in a consistent browser/font environment before promotion.
- **Quiz visual acceptance.** AYA-106 left human acceptance and mandatory
  Playwright MCP inspection outstanding, especially for mobile results adapted
  from desktop. Recheck acceptance records before considering this resolved.

The first four items come from [AYA-110](https://linear.app/ayan87/issue/AYA-110)
and its [historical architecture record](https://github.com/ayankz/oi-boy-edu/blob/b46ea0c8e0688338d7a87cee8bd53386f7181611/docs/architecture.md).
The source reports provide no dedicated follow-up issue IDs for these items.

## Historical verification limitations

These describe the AYA-106/AYA-110 runs, not confirmed current failures.

- **Local build environment:** default Turbopack builds failed binding a worker
  port (`EPERM` / `Operation not permitted`), including escalated retries. Webpack
  production builds passed separately; the default build command was unchanged.
  AYA-110 used macOS, Node 24.21.0 and Next.js 16.4.6. PR CI results were not
  established by those local runs.
- **Browser tooling:** Playwright MCP navigation/close encountered an occupied
  browser profile (`Browser is already in use … use --isolated`). Playwright Test
  or isolated sessions supplied evidence, without satisfying the MCP inspection.
- **Reference availability:** Stitch returned HTML/CSS/assets but empty screenshot
  resources; AYA-110 also reported the DESIGN.md design-system node unavailable.
  AYA-106 reference PNGs were local Chromium renders, not original Stitch exports.
- **Reference discrepancies:** Quiz desktop HTML reported 1280px despite its
  1440px label; mobile reported 884px height but was rendered at 390×844. Contrary
  to AYA-106's description, retrieved mobile HTML lacked results; no separate
  tablet reference was specified. Preserve this distinction in future acceptance.
- **Test results:** AYA-106 reported 116 unit tests and nine targeted Quiz/Practice
  checks passing. AYA-110 reported 137 unit tests, 12 browser checks passing and
  nine failures caused by absent approved baselines. Its 24 before/after pairs
  passed Playwright comparison at threshold 0.2 with `maxDiffPixels: 0`; 20 were
  byte-identical. This was preservation evidence, not baseline or design approval.
- **Integration limits:** browser fixtures replaced authentication, content and
  persistence; production WordPress/Firestore integration was not verified. The
  external YouTube frame was blocked in before/after runs while retaining geometry.
- **Console observations:** the skyline image emitted an LCP warning; Quiz retry
  checks intentionally simulated HTTP 503. Neither observation confirms a current
  production failure. The reports recorded no page exceptions or horizontal overflow.

## Sources and recovery

- [AYA-106](https://linear.app/ayan87/issue/AYA-106), [PR #18](https://github.com/ayankz/oi-boy-edu/pull/18), [commit b88952c](https://github.com/ayankz/oi-boy-edu/commit/b88952cfcf312634424cdd660fc3c22f2d57b824): [original report and screenshot links](https://github.com/ayankz/oi-boy-edu/blob/b88952cfcf312634424cdd660fc3c22f2d57b824/docs/aya-106/README.md).
- [AYA-110](https://linear.app/ayan87/issue/AYA-110), [PR #19](https://github.com/ayankz/oi-boy-edu/pull/19), [commit b46ea0c](https://github.com/ayankz/oi-boy-edu/commit/b46ea0c8e0688338d7a87cee8bd53386f7181611): [original migration report, measurements and comparison links](https://github.com/ayankz/oi-boy-edu/blob/b46ea0c8e0688338d7a87cee8bd53386f7181611/docs/aya-110/README.md).
- Related implementation context: [AYA-105 Practice](https://linear.app/ayan87/issue/AYA-105), [PR #17](https://github.com/ayankz/oi-boy-edu/pull/17), [AYA-91 Quiz engine](https://linear.app/ayan87/issue/AYA-91).
- Approved reference IDs remain in the Linear issues. Quiz project: `17117729013776340174`; desktop `node_7750112189883093444`, mobile `node_12643901616932188782`; shared desktop `node_7512162534714101783`, shared mobile `node_7752884714750199066`.

The removed task folders contained review artifacts, not approved regression
baselines. Their full evidence remains recoverable from Git at the commits above.
