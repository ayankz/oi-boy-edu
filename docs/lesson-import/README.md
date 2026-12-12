# Lesson import and failure isolation investigation

Changes are local, on `ayankznz/aya-94-verify-published-lesson-import-protection`. No commit, PR, deployment, production data edit, account permission change or infrastructure change was performed.

## Root causes and evidence

Read-only inspection covered the deployed n8n workflow, WordPress 7.2, ACF 6.8.12, post type registration, ACF field definitions, actual stored metadata and authenticated in-process REST requests. No n8n/WordPress MCP connector was available; inspection used SSH/IAP. Linear AYA-86 and AYA-94, including comments, attachments and relations, were reviewed. AYA-94 requires published-lesson protection and documenting concurrency limits.

1. **JSON escaping was removed at metadata storage.** The n8n `Prepare WordPress Payload` node uses `JSON.stringify` once for each exercise array and sends an object as the HTTP JSON body. That serialization is correct. Practice (`field_6b0e37899499c`) and Quiz (`field_6b0e37b19499d`) are REST-visible ACF textareas with `new_lines` empty, not rich text fields. ACF's REST `update_fields()` passes strings to `acf_update_value()` → `acf_update_metadata_by_field()` → `ACF\Meta\MetaLocation::update_value()` → WordPress `update_metadata()`. WordPress calls `wp_unslash($meta_value)`, removing the backslashes that belong to the serialized JSON. Local Zod runs before that write and cannot detect subsequent storage damage. The old workflow acknowledged the write without reading storage back. A real ACF write of unslashed JSON reproduces the corruption in the disposable integration suite.
2. **Authenticated does not mean globally visible.** The deployed workflow matches the Git export (version `e29d9326-5be5-4375-9f3e-3f7dc7556b58`): its lesson lookup already uses Basic Auth and `status=publish,draft`. The importer is user 2, a Contributor. Existing Unit 15 draft 61 (`present-perfect-1`) belongs to administrator user 1; user 2 cannot `edit_post` 61. The same slug query returns draft 61 to the administrator and `[]` to the Contributor. Both `view` and `edit` contexts work for the administrator; merely adding edit context does not grant permissions. The importer interpreted `[]` as absence and created user-2-owned draft 63 (`present-perfect-1-2`). Draft 61 currently contains malformed practice JSON; draft 63 currently has parseable practice. These are current read-only observations, not repairs of the earlier production incident.
3. **Collection validation coupled unrelated lessons.** `fetchPage()` used `z.array(LessonSchema).safeParse(body)`, so a single invalid lesson rejected the complete lessons page and therefore course consumers. The old JSON field schema also converted missing values to `[]` and explicitly accepted empty lists. That fallback has been removed.

## Implemented changes

- [WordPress MU plugin](../../wordpress/mu-plugins/oi-boy-lesson-import.php): authenticated `GET/POST /wp-json/oi-boy/v1/lesson-import`. GET resolves across authors and statuses, but returns identity/status/module metadata only after all matches pass object-level edit permission checks; otherwise the whole lookup returns a generic 403. POST repeats identity resolution under a per-database, per-slug MySQL advisory lock; uses a transaction and post row lock; rejects ambiguous slugs, wrong modules, non-drafts and unauthorized edits. It checks that posts/postmeta use InnoDB and that the inspected ACF field keys and types match. `wp_slash()` is applied once at the PHP storage boundary, as the inverse of metadata unslashing. Raw stored exercises must match byte-for-byte before commit; failures roll back.
- [n8n export](../../n8n/workflows/import-lesson.json): uses the global lookup and atomic upsert, then performs an independent authenticated REST GET with `context=edit` and `acf_format=light`. Identity, draft status, module, JSON parsing and exact exercise strings must match before a success response. The export is inactive pending a separately authorized rollout.
- [Import CLI](../../apps/web/scripts/import-lesson.ts) and [Makefile](../../Makefile): retain strict pre-import Zod validation; validate the readback receipt with the same exercise schema; reject missing, malformed or modified exercises. The receipt printed to the terminal excludes exercise data. The existing macOS Keychain token remains in use.
- [WordPress client](../../apps/web/src/server/wordpress/client.ts) and [schemas](../../apps/web/src/server/wordpress/schemas.ts): validate lessons individually on every collection page and omit invalid ones. Emit JSON-line diagnostics with event, lesson ID, slug, field path, validation code and reason, without raw exercise content. Invalid collection envelopes, HTTP failures, network errors and unreadable response JSON still throw upstream failures. Courses and modules keep their existing validation.
- [Course resolution](../../apps/web/src/server/wordpress/course-content.ts), lesson/practice/quiz pages and progress mutations: distinguish a missing lesson from an invalid one; display only “Lesson temporarily unavailable” for invalid direct access. All outlines, resume recommendations and completion denominators consume filtered lessons. Existing progress for excluded lesson IDs cannot put them back in navigation. Invalid lessons cannot receive progress writes. No malformed exercise data or raw Zod error is passed to student UI.

No quotation substitution, empty-array substitution or Zod relaxation was used. Educational source files are unchanged.

## Validation

- Vitest: **151 tests passed**, including mixed valid/invalid collections across pagination, multiple invalid lessons, safe diagnostics, malformed fields, direct lesson/practice/quiz routes, progress-write rejection, upstream WordPress failures, import receipts and executing exported n8n Code node logic.
- ESLint and Next.js typecheck passed. `git diff --check` passed.
- Production compilation passed with `npx --no-install next build --webpack`. Default Turbopack builds failed because their worker could not bind a local port, including an escalated attempt. No builder configuration was changed.
- Disposable **WordPress 7.2 / ACF 6.8.12 / MySQL** integration suite: **28 assertions passed**. Covers exact quotes/backslashes/Unicode/escaped Unicode/control-character storage, independent authenticated REST readback, reproducing the old escaping failure, same-ID reimport, reproducing Contributor-hidden drafts, collision visibility, explicit permission denial without duplication, published content/metadata immutability, rollback on corruption, four concurrent imports converging on one ID, and concurrent publication winning before the import obtains its row lock.
- Full Playwright suite: **14 passed, 10 failed**. Nine failures explicitly report missing approved baselines for existing login/catalog/course screenshots. One desktop quiz navigation timed out; an isolated rerun of both desktop quiz tests **passed (2/2)**. The new failure-isolation test passed at **1440×1024, 768×1024 and 390×844**, including lesson, practice and quiz URLs, no exercise iframe/submit controls, no page errors and no horizontal overflow. Approved baselines were not created or overwritten.
- Playwright MCP inspected the running fixture app at all three sizes. The unavailable paragraph uses Recursive, 16px/24px, charcoal `#1D1B19` on paper `#F4EFEA`; its bounding boxes are desktop `(272,100,1136,24)`, tablet `(24,93,720,24)`, mobile `(16,85,358,24)`. No overflow or console errors; mobile navigation closes on Escape. An existing skyline image LCP warning remains.

Implementation screenshots (review candidates, not approved regression baselines): [desktop](screenshots/unavailable-desktop.png), [tablet](screenshots/unavailable-tablet.png), [mobile](screenshots/unavailable-mobile.png).

Root DESIGN.md and the approved Stitch UI kit `node_12956726655404418139` HTML/CSS were reviewed. Stitch returned no screenshot for that node, and there is no approved unavailable-lesson screen. The implementation reuses the existing plain status-message pattern and shared shell. Exact reference screenshot comparison and final human visual acceptance remain outstanding.

## Running the regressions

```sh
cd apps/web
npm test
npm run lint
npm run typecheck
npx --no-install next build --webpack
```

For the WordPress tests, supply an extracted ACF plugin source directory (tested with 6.8.12). The plugin source is not vendored and production data/credentials are not required. The local Compose environment has no published host ports and a temporary MySQL data directory.

```sh
# From the repository root:
export OI_BOY_ACF_SOURCE=/absolute/path/to/advanced-custom-fields
make test-import-wordpress
# After reviewing any failures:
docker compose -p oi-boy-import-regression -f wordpress/tests/compose.yaml down --volumes
```

Browser checks use isolated authentication and fixtures, with no production WordPress/Firestore dependency:

```sh
make test-visual VISUAL_PORT=3102
```

## Rollout prerequisites and limits

These are instructions for a future authorized rollout, not actions performed here. Install the MU plugin before activating the updated n8n export; roll out the CLI and application changes with it. Verify the runtime field definitions and transactional tables, bind existing Basic Auth credentials, then validate an authorized test draft and published rejection before normal imports.

### Minimum n8n service-account capabilities

Use a dedicated authenticated WordPress account with `read` and explicitly grant `oi_boy_import_content` for all custom import routes (lesson GET/POST and module POST). Generic `edit_posts` alone no longer grants endpoint access. The plugin does not grant capabilities or change roles; provision permissions separately during an authorized rollout.

- To create draft lessons, grant the capability named by `get_post_type_object('lesson')->cap->create_posts`. WordPress insertion does not enforce this itself; the endpoint now checks it before insertion.
- To update or look up an existing lesson, the account must pass `current_user_can('edit_post', $lesson_id)`. Grant the lesson post type's mapped editing capabilities appropriate to ownership; editing other authors' drafts normally also requires its `edit_others_posts` capability. The dedicated import capability does not bypass object permissions. Lookup denies the whole request if any match is unauthorized, without returning lesson IDs, status, module metadata or collision details. POST checks these permissions before reporting existing status, relationships or collisions and rechecks the selected object under the row lock.
- To reuse a module, the specified published course must be readable (`read_post`); no module creation or publication capability is required. To create a missing published module, additionally grant the capabilities named by `get_post_type_object('module')->cap->create_posts` and `->cap->publish_posts`.

Use the actual registered post type capability mappings; `create_posts` commonly aliases `edit_posts`, and custom post types may use distinct names. Lesson publication, deletion and administrative capabilities are not required for draft imports. Do not grant a broad administrator role merely to enable imports.

The previously inspected Contributor still cannot edit administrator-owned drafts, and must also receive the dedicated import capability before using these routes. It receives an explicit 403 rather than creating a duplicate. Updating such a draft requires an appropriately authorized credential or a separately approved permission/ownership change; no account was elevated here. Existing duplicate or malformed WordPress records remain for explicit editorial review. Do not automatically delete duplicates or repair exercises.

Imports through the new endpoint serialize with one another, and existing post rows are protected against concurrent publication. Unrelated plugins that perform their own commits or nontransactional external side effects cannot be rolled back by this handler. Direct database writers or other creation paths do not participate in the import advisory lock. Next.js retains its existing 60-second WordPress cache policy; isolation is applied whenever cached or fresh lessons are parsed.

## Bug 4: automatic module resolution and creation

This follow-up was implemented and reviewed statically only. No new tests were written; no tests, lint, typecheck, builds, browsers, screenshots, deployment or production data operations were run for Bug 4. The validation results above describe the earlier Bugs 1–3 checkpoint, not verification of this follow-up.

The old `Resolve Module ID` node unconditionally threw when the published module lookup returned no match, producing a generic workflow failure. The workflow now calls authenticated `POST /wp-json/oi-boy/v1/module-import`, then verifies the returned module ID, slug, published status, course ID and positive order before finding or writing a lesson. Module errors are routed to an explicit webhook response with the original HTTP status and a descriptive error code/message; the CLI displays that message. A missing course receives a controlled 404 and is never created.

`schemaVersion` stays **1**. The import schema now accepts:

```json
"module": {
  "slug": "example-grammar-module",
  "title": "Example Grammar Module",
  "description": "<p>An example module description.</p>",
  "order": 16
}
```

See the complete [lesson import JSON example](lesson-import.example.json). This is illustrative import content, not a production data change.

- `slug` remains required. `title`, `description` and `order` are optional in the local schema for backward compatibility. When supplied, title must be nonblank, description must be a string, and order must be a positive integer.
- Existing files with only `"module": { "slug": "existing-module" }` continue to work when that published module belongs to the specified course. Existing title, description and order are never overwritten, even when different metadata is supplied.
- If the module is absent, all three additional fields are required. Description may be `""`; it must still be explicitly present. Missing fields return **422 `module_metadata_required`**, listing the exact fields required. No defaults are invented from the lesson title or order.
- The WordPress handler validates the existing published course's ID, slug and readability, then rechecks it under a database row lock. It never inserts a course. A hidden, unpublished, ambiguous or wrong-course module is rejected explicitly instead of being mistaken for an absent module or being silently renamed/reassigned.
- A per-database module-slug lock and transaction serialize repeated/concurrent imports, with lookup repeated inside the lock. Module creation uses the existing module ACF course field `field_6b0e25010faa8` and order field `field_6b0e255a0faa9`, whose definitions are checked first. Stored identity, publication, course relationship and order are verified before commit; verification failures roll back the creation. Slug collisions across courses return a conflict, preventing WordPress from silently creating a suffixed duplicate.
- A new module is published so it can be used by the existing lesson importer. Creation therefore requires the module post type's creation and publication capabilities. A Contributor granted `oi_boy_import_content` can reuse eligible modules but cannot publish a new one without the mapped publication capability; missing permission returns a descriptive **403**. Use an appropriately authorized credential when automatic module creation is needed. No permissions were changed.
- Module resolution commits before the lesson import step. If a later lesson import fails, the verified module remains and is reused by a retry. Existing lesson JSON serialization, draft idempotency, published protection, exercise readback validation and server-side failure isolation remain in place.

For a future authorized rollout, install the updated MU plugin exposing **both** import endpoints before activating the updated workflow, and distribute the updated CLI/schema together. Testing and deployment of this follow-up remain separate steps. No infrastructure changes are needed.

## Security and integrity hardening follow-up

This follow-up was implemented and reviewed statically only. No tests were written or run; no Playwright, builds, lint or typecheck were run. Earlier validation results above apply only to their stated checkpoints.

All import routes now require `oi_boy_import_content`, with separate lesson creation and existing-object permission checks as described above. An omitted `acf.youtube_video_id` leaves an existing value untouched; a new lesson without it expects an empty stored value. An explicitly supplied value must be an 11-character YouTube ID (including rejecting null). Before committing, raw persisted module and order must validate as integers equal to the payload, and the video ID must exactly equal the supplied or preserved value. Any mismatch follows the existing rollback path, alongside exercise and identity verification. The existing JSON escaping, collision handling, draft-only protection, locks, transactions, module resolution and application failure isolation remain in place. Runtime verification of these changes remains outstanding.
