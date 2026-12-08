# PartsDB

A technician workspace for parts, machines and workshop knowledge: approved ordering information, machine compatibility, repair guides and bench references.

## Current revision

| Component | Revision |
| --- | --- |
| Application | `0.37.0` |
| Database | `0.16.0` |

PartsDB uses semantic revisions: major revisions represent incompatible architectural changes, minor revisions represent new features or schema capabilities, and patch revisions represent compatible fixes. Every release must update the application revision, database revision when the schema changes, and this README.

The application footer displays both revisions so a frontend/database mismatch is visible immediately.

## Delivery process

- Work is delivered as small, independently testable pull requests.
- Database migrations must be backward-safe and pass the Supabase workflow before merge.
- Completed roadmap items are removed from **Action plan** and recorded under **Updates**.
- Backup/export/import compatibility must be checked whenever tables or relationships change.

## Action plan

### Possible features — undecided

Ideas for consideration only; these are not approved or scheduled for implementation.

- **Repair-log photo crop tool:** movable/resizable crop rectangle with Apply, Cancel and Reset crop, usable with a mouse or touch. Preserve the original photo, keep annotations aligned, and carry the crop consistently into saved logs, PDF exports and backups. **Status: undecided; no implementation commitment.**

### Later expansion

- Follow the remaining [frontend review](docs/frontend-review-2026-10-18.md) work: transactional part approval/editing, server-side search, lazy Workshop media and broader authenticated browser coverage. Company saves, machine-photo replacement and on-page part-upload retries are covered by 0.30.0.

- Add machine manuals and service notes after machine search/details are stable.
- Add controlled machine change requests with title, notes and compressed images.
- Keep machine documents, notes, requests and images separate from part-request records.

## Navigation

Sign in opens **Home**, with separate **Parts**, **Machines** and **Workshop** landing pages. The main navigation selects a module; the secondary navigation contains that module's tools. Administration and account controls remain separate.

- **Parts:** Search parts, add a part, my requests and parts list / BOM.
- **Machines:** Search machines, then open compatible parts and approved repair logs from a machine.
- **Workshop:** Repair logs (with automatic saving) and bench references (notes, images and datasheets).
- Existing `/dashboard` search bookmarks remain valid. Existing `/workshop?log=...` links redirect to the matching repair in `/workshop/logs`.

## Updates

### `0.37.0` / database `0.16.0` — 8 December 2026

- BOM exports now offer Excel and PDF with the main catalogue picture for each part: contained thumbnails plus a Photos sheet or larger-picture appendix, with internal navigation. Pictures are embedded for offline use; quantities, part numbers (including leading zeros), preferred supplier, supply type, compatible machines and line notes are retained. CSV remains available as a text-only option. Photo downloads use the signed-in user's existing storage permissions; a failed picture download stops the export with a retry message rather than silently omitting pictures.
- Mobile BOM quantities can be cleared while typing a replacement. Valid whole numbers update the cart immediately; leaving an empty or invalid entry restores the last valid quantity. Export preparation uses a fixed snapshot and prevents simultaneous exports or local edits while pictures are being prepared.
- Added lazy-loaded ExcelJS for `.xlsx` generation. No database migration; existing BOM carts, catalogue data, guides and backups are unchanged.

### `0.36.1` / database `0.16.0` — 6 November 2026

- Added the linked machine manufacturer to Workshop Job details as a read-only field, with the same name in guide metadata and PDF introductions. Selecting another machine updates its displayed manufacturer. Existing records resolve the current manufacturer through the machine catalogue, including linked inactive machines when visible, without rewriting any guide content or approvals. No migration or dependency changes.

### `0.36.0` / database `0.16.0` — 5 November 2026

- Applied the approved compact Workshop toolbar: labelled outline-icon actions on desktop; icons with accessible names and hover/focus hints on mobile, keeping generous tap targets. Done editing remains the primary orange action; red × Discard update sits opposite green Submit update → in one row near the top.
- Shared save, open-guide and PDF controls are used in the editor, guide reader and step editor. Save state remains visible; unchanged/readonly/saving states keep saving disabled. Comparison details and submission/review panels are separated from the main editing fields.
- Required change summaries, actual-change checks, stale-comparison blocking, review permissions, autosave, safe discard and edit-session navigation locks are retained. Existing guide data and database 0.16.0 are unchanged; no migration or new dependencies.

### `0.35.0` / database `0.16.0` — 5 November 2026

- Workshop starts at the repair overview. Existing repairs, including private drafts, open for reading; Update log explicitly enters the editor. Direct permitted edit links and new repairs still open in editing mode.
- Done editing waits for saving, keeps the draft without submitting it, returns to viewing in Workshop and unlocks the repair list. Save failures keep the editor open. While editing, repair switching, library filters, New repair and opening another recovery draft are disabled, with handler guards as well as visible controls.
- Discard update keeps the user in the workshop overview and preserves the published guide. No database migration or changes to existing guides.

### `0.34.0` / database `0.16.0` — 5 November 2026

- Workshop lists and labels follow guide approval: My work contains private drafts and returned submissions; My submissions contains pending reviews; published guides remain in the approved library regardless of their older job status. No existing records, IDs, photos, approvals or repair progress are rewritten, and no database migration is required.
- Save changes is available only for unsaved content; reverting to the last saved content clears the change state. Autosaving, conflict checks and device recovery remain in place.
- Update editing offers Return to guide (save and keep the proposal) and Discard update (remove the whole proposal, including saved edits, while keeping the published guide). New drafts use Discard draft. Repair progress is labelled separately from guide approval.

### `0.33.0` / database `0.16.0` — 5 November 2026

- Added a focused guide page at `/workshop/guides/[id]`, with the document, PDF download and optional Update log action. Notebook lists, creation, review panels and module navigation stay out of the reading view.
- Machine/search guide links and existing `view=guide` bookmarks open the focused page. Open guide in the notebook saves pending edits before navigating. Update log returns to the notebook editor under the existing update and review permissions.
- The viewer loads only the requested repair and its photos, retaining sign-in, active-account, record privacy and standby checks. No database or dependency changes.

### `0.32.0` / database `0.16.0` — 4 November 2026

- Submitted, approved and returned repair logs open in a document viewer by default, including administrator review. Successful submission immediately switches to viewing; editing is an explicit permitted action.
- Replaced the one-step reader with a continuous PDF-style document: job metadata, fault, preparation, parts, numbered instructions/photos, testing and outcome. Portrait photos sit beside instructions on desktop and stack on phones. Viewer and PDF share empty-step filtering.
- Any active signed-in user can use **Update log** on an approved repair. It creates or resumes a separate private update draft in the same editor used to create a repair. The approved version stays published while changes are prepared and reviewed.
- Updates require a What changed? note and actual repair changes. Administrators see before/after details, added/removed/reordered steps, replaced photos, changed annotations and part quantities before approving or returning an update.
- Approval replaces the original approved record atomically, retaining its ID, creator, machine links and audit evidence. A stale approved revision blocks submission/approval; authors can withdraw/refresh their comparison without losing their draft. Shared comparison photos are protected and included in backup/restore.
- Kept submission/review actions in a separate expandable panel and retained standby protection and PDF export. Database 0.16.0 adds update proposals and reviewed publication.

### `0.31.3` / database `0.15.0` — 4 November 2026

- Fixed cropping that remained in 0.31.2: the image compatibility layer applied inline cover styling and square CDN sizing to signed Storage images, overriding the page styles despite the unoptimized flag.
- Part and machine thumbnails, galleries, upload/review previews and enlarged viewers now share a native stored-image component that preserves the original signed URL and lets the whole-image layout control sizing.
- Reproduced the failure with the real image runtime and a tall Storage image, then checked the actual enlarged viewer and preview components on desktop and phone layouts. No database or dependency changes.

### `0.31.2` / database `0.15.0` — 4 November 2026

- Fit entire pictures into catalogue previews, upload/review grids, machine thumbnails, machine editing and machine details without cropping or stretching. Portrait and wide images keep their proportions inside consistent preview boxes.
- Replaced the part-image hover zoom with a highlight so hovering also keeps the whole image visible. Existing part hover previews, full-size viewers and Workshop previews already fit complete images. No database or dependency changes.

### `0.31.1` / database `0.15.0` — 4 November 2026

- Renamed the machine and company edit buttons to Save changes. Saving stays disabled until saved fields, company roles or the machine image change, and becomes disabled again after reverting or successfully saving. New-record buttons retain their Add wording.
- Compare the values that will actually be saved, ignoring trimmed whitespace, empty optional fields and company role ordering. No database changes.

### `0.31.0` / database `0.15.0` — 4 November 2026

- Added six backup section checkboxes and Select all. Linked catalogue sections are included automatically; photos and documents follow their section.
- Calculate record/file counts and estimated transfer size from a consistent database snapshot and Storage metadata before downloading media. Unknown file sizes are identified; prepared ZIPs show their exact byte size before a separate Download action.
- Added portable ZIP v5 with explicit section scope, complete file inventory, SHA-256 checksums and archive validation. All selected Workshop records, including private repairs, bench references, photos and PDF datasheets, can be backed up by an active administrator. Authentication accounts, passwords, system audit history and server mode are excluded.
- Added expiring administrator backup sessions whose file permissions cover exact selected paths without changing ordinary Workshop visibility. All database rows are included without the REST page limit.
- Restore selected sections by merging records; unrelated records and unselected sections remain. Full replacement requires all six sections and explicit RESTORE confirmation. Files stage at new paths before an atomic database transaction; existing files are retained. Concurrent edits stop restore rather than overwrite newer changes. Uploads and uncertain acknowledgements can be retried.
- Preserve matching profile ownership and remap missing source users to the restoring administrator; imported starter editions from missing owners become standalone references. Keep Unknown protected and server mode outside archives. Maintenance imports return to standby. ZIP v4 catalogue backups remain readable as merge-only imports.
- Added backup/archive/browser and SQL privacy, scope, retry and transactional-restore checks. See [Backup guide](docs/portable-backups.md) for scope and limits. Apply the database migration before deploying this frontend. No runtime dependency changes.

### `0.30.0` / database `0.14.0` — 4 November 2026

- Ensure every installation has an active built-in Unknown supply type, independent of optional development seed data. Database triggers prevent deletion, deactivation, code changes and truncation; administrators can still rename its display label.
- Explain Unknown's protected status in Reference Data. Company editor reports missing defaults and lookup errors with a retry action instead of silently disabling creation for missing reference data.
- Save company identity and roles in one administrator-only, standby-aware transaction. Repeated saves reuse the record ID and reconcile roles safely; both company creation screens use this operation.
- Explicitly grant authenticated access to later-created catalogue tables on clean installations, retaining their administrator-only mutation and standby row policies.
- Upload and link replacement machine photos before removing old objects. Failed or uncertain links retain uploaded objects for safe recovery rather than risking broken saved photo links.
- Stop part submissions on photo failures, retain the same saved draft and reuse acknowledged uploads when retrying on the open form. Disable editing during saves. Unlinked Storage objects may remain after failures or removed draft photos; automatic orphan cleanup is outside this release.
- Preserve Unknown during portable catalogue restore and map an archive's default row to the destination ID, reactivating older archived defaults. Archives that omit Unknown retain the installed default. ZIP format remains version 4; existing catalogue/Workshop scope and write-mode safeguards remain in place.
- Add database and upload/retry regression coverage. No runtime dependency changes. Apply the database migration before deploying this frontend.

### `0.29.2` / database `0.13.1` — 3 November 2026

- Repair PDF filenames now begin with the sanitised machine name, followed by an underscore and the repair title; records without a machine retain the existing title-based fallback.
- Added Add Company and Add Machine actions to their full editors. Each opens a blank record, focuses the name field and saves through the existing database relationships and image workflow.
- Creation actions and saves remain unavailable in standby mode. Added filename and editor-action regression coverage; no database migration or dependency changes.


### `0.29.1` / database `0.13.1` — 31 October 2026

- Moved the circumference diagram’s diameter measurement outside the circle.
- Added dotted extension lines from the circle edges and a double-ended external dimension line, while retaining the internal radius indicator.
- Added diagram regression coverage. No database migration or dependency changes.


### `0.29.0` / database `0.13.1` — 31 October 2026

- Added a top-level Calculators module designed to accommodate additional workshop tools.
- Added a circumference calculator with editable radius, diameter and circumference fields; changing any field recalculates the other two.
- Added millimetre, centimetre, metre and inch conversion, three-decimal display formatting, input validation, clearing and responsive phone/desktop layouts.
- Added unit, calculation and navigation regression coverage. No database migration or dependency changes.


### `0.28.3` / database `0.13.1` — 27 October 2026

- Repair logs can now be marked Completed without a completion date, testing notes or outcome notes.
- Testing and outcome fields remain available as optional notes and continue to be included when entered.
- Removed the matching browser and database completion restrictions, clarified the Workshop status help text and added regression coverage.


### `0.28.2` / database `0.13.0` — 23 October 2026

- Added explicit validation for placeholder manufacturer part numbers such as “unknown”, with red field highlighting and instructions to leave unavailable numbers blank.
- Duplicate approval errors now name the conflicting part number and match count, highlight exact matches in red and provide specific individual and bulk-review messages.
- Kept description and machine similarity protection active when no manufacturer part number is available.


### `0.28.1` / database `0.13.0` — 21 October 2026

- Simplified repair PDF export to one Download PDF action using the established Workshop guide layout; removed the report/guide selector and unused report renderer.
- Added Download PDF to the editor header, renamed Finish & export to Export & notes, and collapsed the final questions into optional disclosures. Draft export does not require final notes; Completed validation is unchanged.
- Omit entirely blank steps from PDFs without deleting them from the saved log; keep photo-only/text-only steps and number exported steps continuously. Omit empty fields/sections and retain recorded fault, tools, parts, testing and outcome.
- Moved record/revision/export metadata to the footer to free photo space. Preserved portrait text beside photos, landscape text above photos, small centred captions and measured two/three-step pagination.
- Refresh live photo links before PDF/ZIP export; missing saved photos fail PDF export visibly instead of being silently dropped.
- Added sparse-log, recorded-content, blank-step and missing-photo regression cases; rendered and visually checked mixed-orientation and final-notes PDF samples.
- No database migration or dependency changes. ZIP remains a separate portable archive with all saved steps.


### `0.28.0` / database `0.13.0` — 18 October 2026

- Reviewed frontend structure and recorded findings, validation and prioritised follow-ups in [Frontend review](docs/frontend-review-2026-10-18.md).
- Indexed catalogue search, removed cross-module data loading, paged growing lookup lists, and added working sort controls and Ctrl/Cmd+K search focus.
- Consolidated copy buttons and machine selection; fixed stale machine names on clearing selection. Added native photo dialog keyboard/focus behaviour and reduced-motion support.
- Added BOM lookup failure/retry handling and export protection, stale-response guards, connection-error feedback and missing admin mutation error checks.
- Process photo batches sequentially with failure cleanup; batch Workshop signed-photo requests. Compression settings and stored image formats are unchanged.
- Added frontend TypeScript checking to CI, fixed existing type errors, and added search/sort/image cleanup regression coverage.
- No schema, dependency or permission changes. Larger transactional-save, server-search and component-splitting work is recorded in the review.


### `0.27.1` / database `0.13.0` — 18 October 2026

- Replaced the machine-profile compatible-parts list with a linked part count. Opens Parts search with that machine selected, including ordering-group compatibility.
- Machine links reset unrelated saved search filters and scroll position; zero-part machines retain their filter rather than showing unrelated parts. Failed counts show an error instead of a misleading zero.
- No database migration or dependency changes.

### `0.27.0` / database `0.13.0` — 17 October 2026

- Added a dedicated repair guide view with overview/preparation, Start guide, one annotated photo step at a time, Previous/Next, an all-steps list, parts used, testing/outcome and guide PDF download.
- Machine links and approved/completed repair selections open guide view. Own drafts continue opening in the editor; the administrator review workflow retains its editor by default.
- View guide saves pending edits first and remains in the editor on failure. Edit log appears only when existing ownership, publication and server-mode permissions allow editing. Guide photos omit markup controls and editing prompts.
- The same view can be tried in the device-local Workshop preview. Added default-view regression coverage; autosave and database permissions remain unchanged.
- No database migration or dependency changes.


### `0.26.1` / database `0.13.0` — 17 October 2026

- Added an X logs link to each machine search card, counting approved shared repairs for that machine. Zero-count links open the empty repair section; failed lookups show Logs unavailable rather than a false zero.
- The link jumps to the machine's Approved repair logs section after asynchronous page loading, accounting for the sticky navigation height.
- Paged approved-repair queries in search and machine details so counts and lists include results beyond the first 1,000 records. Private and pending logs remain excluded.
- Updated revision and release log. No database migration or dependency changes.


### `0.26.0` / database `0.13.0` — 17 October 2026

- Home and the top-bar Machines link now open machine search directly. Removed Machines Overview from the option bar and redirected /machines to /machines/search.
- Added 40 px machine-photo thumbnails to search cards, with the same desktop hover/keyboard preview and missing-photo fallback as parts.
- Shared thumbnail loading now selects the correct private Storage bucket for parts or machines; existing part/BOM previews remain supported.
- Retained the global sticky navigation and updated navigation regression checks. No database migration or dependency changes.


### `0.25.1` / database `0.13.0` — 17 October 2026

- Removed Parts Overview from the option bar and replaced its page with a redirect to Search parts. Old overview bookmarks no longer show the big-button landing page.
- Parts navigation starts with Search parts, followed by Add part, My requests and Parts list / BOM. Sticky navigation is retained.
- Updated navigation regression checks. No database migration or dependency changes.


### `0.25.0` / database `0.13.0` — 17 October 2026

- Home's Parts card and the main Parts tab now open Search parts directly. Existing /parts links redirect to search; the optional big-button overview remains under /parts/overview through the Overview tab.
- Kept the main navigation and module option bar together in a sticky header so both remain available while scrolling, including wrapped phone layouts.
- Updated navigation regression coverage, application revision and release log. No database migration or dependency changes.


### `0.24.4` / database `0.13.0` — 17 October 2026

- Added the existing 40 px part-photo thumbnail and desktop hover/keyboard preview to BOM rows, using the first image in display order.
- Preserved stacked description/part-number typography, separate copy controls, supplier divider and existing BOM actions. Missing photos retain the box icon.
- Reused signed-link loading and image-error fallback from parts search. CSV format, database and dependencies are unchanged.


### `0.24.3` / database `0.13.0` — 17 October 2026

- Removed the separate Part number column from parts search. Each Part cell now shows the description above the manufacturer part number, with separate copy icons aligned to each line.
- Matched BOM typography: bold 12 px description, muted 10 px part number and 4 px spacing. Retained the thumbnail and vertical divider beside the combined Part cell.
- Updated header and responsive grid tracks for the combined column. No database migration or dependency changes.


### `0.24.2` / database `0.13.0` — 17 October 2026

- Corrected parts search to retain vertical separators beside the copy controls instead of switching to a horizontal divider at desktop/sidebar widths.
- Kept aligned column headings down to 700 px, with flexible tracks; narrower phone rows retain vertical copy-field dividers without extra horizontal section rules.
- No database migration or dependency changes.


### `0.24.1` / database `0.13.0` — 17 October 2026

- Added separate description and manufacturer-part-number copy buttons to parts search, with success/failure feedback and accessible labels.
- Replaced overlapping search-row actions with a shared header/row grid, explicit BOM action column and subtle separators beside copy fields.
- Mobile rows retain both copy controls, machine details, thumbnails and BOM controls; part navigation uses separate description/open links so copying never navigates.
- No database migration or dependency changes.


### `0.24.0` / database `0.13.0` — 17 October 2026

- Parts search shows the first photo by display order in the existing 40 px thumbnail space, with the box icon retained for missing/unavailable images.
- Desktop hover or keyboard focus opens a larger contained preview outside the results table, without shifting rows. Escape, scrolling, resizing or leaving the thumbnail closes it; touch users can open the part record as before.
- Private photo links are requested as thumbnails approach the viewport and refreshed while mounted. Image loading failures do not block search.
- No database migration or dependency changes.


### `0.23.0` / database `0.13.0` — 17 October 2026

- Parts search now treats every member of a Consider ordering with group as matching all machines directly linked to any group member. Machine/manufacturer filters, machine-name search and result machine summaries use this same expanded compatibility.
- Machine profiles show the same active group-related parts. Existing direct links are preserved; no duplicate part-machine records are written. Membership changes take effect on the next load.
- Page through part, compatibility and membership reads to avoid truncating expanded results at the first 1,000 rows; surface lookup failures instead of silently using partial compatibility.
- Added regression tests for shared machines, deduplication, unrelated groups, removed membership, multi-page loading and failed pages. No database migration or dependency changes.


### `0.22.1` / database `0.13.0` — 17 October 2026

- Explicitly included .jxl and image/jxl in photo file-picker filters for repair logs/steps, bench references, machines and part images so JPEG XL files can be selected without switching to All files.
- Camera capture filters and existing browser decoding/WebP compression remain unchanged. This fixes file selection on supported browsers; it does not introduce a new JPEG XL decoder.
- No database migration or dependency changes.

### `0.22.0` / database `0.13.0` — 16 October 2026

- Added confirmed repair-log deletion. Creators can delete their non-approved logs; only active administrators can delete approved/shared logs. Administrators can also delete submitted or returned logs they can access.
- Database deletion checks permissions, write mode and expected revision, removes the log and its part links atomically, and audits deletions of submitted/shared records without exposing private drafts.
- Deletion waits for any active save, stops further queued saves, clears the editor and local recovery copies, and removes shared records from future library/machine queries. Other devices' stale saves cannot recreate a saved deleted log.
- Preview deletion stays device-local. Uploaded Storage objects are retained as unlinked files; deletion removes the repair and its photo references, not a guaranteed physical purge of uploaded files or audit history.
- Added database permission and stale-save checks plus autosave/deletion race and failure tests. Catalogue backup format is unchanged; deleting a repair does not delete catalogue parts or machines.


### `0.21.4` / database `0.12.0` — 16 October 2026

- Aligned BOM column headers with row content by giving the actions column the same fixed width in both grids.
- Added a subtle divider and spacing between part copy controls and supplier details, switching to a horizontal divider in the stacked mobile layout.
- No database migration or dependency changes.

### `0.21.3` / database `0.12.0` — 16 October 2026

- Added separate copy icons for the part description and manufacturer part number in each BOM row, matching the part-detail controls.
- Copy controls retain part navigation, show brief success or failure feedback, and appear only for available values. Mobile controls have larger touch targets.
- No database migration or dependency changes.

### `0.21.2` / database `0.12.0` — 16 October 2026

- Fixed My requests, the admin submission queue and request summaries displaying “No machine” when a selected machine has a name but no optional model.
- Request displays now prefer machine_name, fall back to legacy machine_model, and acknowledge additional machine IDs when no primary name is present.
- Added machine_name to the My requests query and admin search. Existing machine links and approval behaviour are unchanged.
- Added regression coverage for named machines without models, legacy requests, additional-only compatibility and genuinely empty requests. No database migration.


### `0.21.1` / database `0.12.0` — 16 October 2026

- Replaced separate search boxes and dropdowns with a single editable combobox everywhere using the shared searchable picker.
- Tap to open, type to narrow and choose a result. Leaving without a selection restores the previous choice. Empty/reset options remain available.
- Added keyboard navigation, disabled-option handling, required-selection validation and form reset support. A hidden native select retains existing change handlers and submitted IDs.
- Option panels render outside clipped cards/modals and reposition for scrolling, resizing and the mobile keyboard.
- Browser fixture checks cover filtering, selected IDs, required validation, form submission and reset. No database or dependency changes.


### `0.21.0` / database `0.12.0` — 16 October 2026

- Added type-to-filter fields to growing dropdowns across parts search, machine search, Workshop machine selection, bench-reference categories/subcategories, part submissions and admin editors.
- Manufacturer, machine, supplier, category and configurable supply-type lists narrow using case-insensitive words. Current selections and empty/reset choices remain available, including when the search has no matches.
- Native dropdowns retain required-field validation, form names/defaults, disabled options, standby fieldset protection and existing change handlers. Search text is not submitted; choosing an option clears the filter and form reset clears it too.
- Short status, sort and export-mode lists remain native. Existing searchable company and primary machine pickers are retained.
- Added filtering regression checks. Application revision and Git history updated; no database migration or dependency changes.


### `0.20.1` / database `0.12.0` — 10 October 2026

- Simplified repair status to Draft and Completed. Legacy in-progress records and device copies load as Draft and are written as Draft on their next save; database compatibility is retained for older clients.
- Repair lists show Draft by default. Admin review queues and directly linked logs retain access to all statuses.
- Mobile now switches between the repair list and editor. New repair, selecting a repair and restoring a draft open the editor directly, with a save-before-return Back to repair list button.
- New repair clears previous search filters and selects Draft. Existing autosave and completion validation remain in place.
- Added legacy-status compatibility coverage. Interactive phone verification remains unavailable in this session.


### `0.20.0` / database `0.12.0` — 10 October 2026

- Added Home and dedicated Parts, Machines and Workshop overview pages with direct links to their tools. Sign-in now opens Home.
- Simplified the main bar to Home / Parts / Machines / Workshop, moved tool links into module navigation, and separated Admin and the account menu. Mobile uses a dedicated four-button module row and wrapping tool links.
- Split machine search from parts search, with independent remembered filters and scroll positions. Machine results retain linked approved repair guides.
- Added direct repair-log and bench-reference routes. Existing repair links redirect, machine details return to machine search, and legacy parts-search links still work.
- Preserved permissions, standby protections, autosave and existing data. No database migration or dependency changes.
- Added route ownership, active navigation and destination tests. GitHub lint, automated tests and build are required before release; interactive browser verification is unavailable in this session.


### `0.19.0` / database `0.12.0` — 10 October 2026

- Repair logs save automatically after a short editing pause, when adding/leaving steps and before switching repairs or exporting. New repairs are saved without needing the manual Save button.
- Added a serialized save queue that retains edits made during an in-flight save and advances the expected revision before saving the newer content. Export waits for the latest save; failed saves prevent normal export and show a recovery ZIP option.
- Added account-scoped IndexedDB recovery drafts with separate editor-session keys, visible Restore/Download/Dismiss controls and refreshed photo links. Recovery preserves revision checks rather than overwriting newer server data.
- Photos added in a batch enter the device recovery copy after each successful upload. Save status distinguishes Workshop saving, device-only recovery, confirmed saves and failures. Device storage failure is surfaced without preventing an available cloud save.
- Added tests for overlapping saves, typing during saves, failures/retry, revision conflicts, export waiting, device-storage failure and delayed recovery writes. No database or dependency changes.

### `0.18.0` / database `0.12.0` — 9 October 2026

- Added a Measure photo tool for double-ended arrows, with matching arrowheads in both PDF formats. Dimension values can be recorded in step instructions; this is a markup tool, not automatic image measurement.
- Extended saved annotation validation to accept double_arrow while retaining coordinate, ownership, approval, revision and standby checks. Existing annotations and archive contents remain compatible with the current app.
- The Workshop parts picker now loads active parts linked to the selected catalogue machine, with paged fetching, machine-switch stale-response protection and clear loading/empty/error states. Select a machine first; already linked repair parts are preserved when changing machines.
- Updated isolated preview examples to demonstrate machine-specific parts.
- Added arrow direction/export geometry and database annotation round-trip/validation checks. Dependencies unchanged.

### `0.17.0` / database `0.11.0` — 9 October 2026

- Added private → submitted → approved repair-log publishing, with creator withdrawal, administrator review notes and return-for-changes/resubmission.
- Approved repairs and their attached photos/parts are readable by all active signed-in users. Only administrators can edit shared records; private drafts remain creator-only. Submitted records are locked for creator edits until withdrawn or returned.
- Added Repair log approvals in the Administrator portal, Workshop library filters and direct repair links.
- Machine search and machine detail pages now list approved repairs for the linked catalogue machine. Submission requires a machine and at least one step.
- Enforced transitions, active accounts, server standby, revisions and photo access in the database; direct table writes cannot bypass approval. Attached photos cannot be deleted through storage while referenced.
- Added review/edit auditing for submitted and shared records, with no unsubmitted draft content in the administrator audit trail.
- Existing logs start private. Repair ZIP exports retain the new publication metadata; catalogue backup/restore scope remains unchanged and catalogue restore remains blocked when repair logs exist. Workshop ZIP restore remains a future feature.
- Added database tests for creator, reader and administrator access, submission/withdrawal, approval, return/resubmission, photo privacy, stale reviews, direct-API bypasses and standby/inactive protection. Browser verification remains unavailable while the local Windows tool runtime cannot start.

### `0.16.3` / database `0.10.0` — 9 October 2026

- Simplified the Workshop guide PDF header: removed the PartsDB / Workshop heading and reduced Workshop guide to 10 pt.
- Added measured step rows that fit up to three steps per page, using fewer where introductory content or longer notes need room. Long instructions continue without clipping.
- Portrait photos have text beside them; landscape photos have text above. Small 8 pt photo captions sit centred directly below each photo.
- Blank guide instructions stay blank; empty preparation and testing sections are omitted. Repair report layout remains unchanged.
- Added automated guide pagination, orientation, caption, blank-text and long-text checks. No database or dependency changes.

### `0.16.2` / database `0.10.0` — 8 October 2026

- Reduced mobile Workshop spacing, headings and initial step-text height while retaining readable fields and touch-sized controls.
- Scaled repair photos down on phones and aligned them left, leaving a 48 px clear strip on the right for scrolling even while a markup tool is active.
- Kept photo aspect ratios and annotation alignment intact; original photos and PDF exports are unchanged.
- No database or dependency changes.

### `0.16.1` / database `0.10.0` — 8 October 2026

- Renamed Photo steps to Steps and open the sequence editor directly from that section. Empty editable repairs start with a new first step.
- Kept title and text editing prominent in every step, with add/replace-photo controls inside the editor.
- The last step changes Next to Add step; new steps open immediately and retain previous draft edits.
- Added Move step left/right controls inside each step, preserving the selected step and its content while reordering.
- No database changes. Dependency versions remain unchanged.

### `0.16.0` / database `0.10.0` — 8 October 2026

- Repair steps open in a focused popup editor; new photo and text steps open automatically.
- Added left-to-right step thumbnails, Previous/Next navigation and horizontal reordering controls. Closing or navigating keeps edits in the draft; Save repair persists the record.
- Photo markup starts with no drawing tool selected, allowing normal viewing and touch scrolling.
- Circle, Arrow and Number must be selected explicitly; selecting the active tool again turns markup off.
- No database changes.

### `0.15.0` / database `0.10.0` — 7 October 2026

- Added up to 12 compressed photos per bench reference, camera/gallery capture, captions and removal before saving.
- Added original-quality PDF datasheets (up to 10 per reference, 20 MB per file), editable titles and downloads. PDFs are included in reference ZIP exports without automatic recompression.
- Added editable categories and optional subcategories (for example Connectors / Molex), with searchable suggestions and library filters.
- Added personal editable editions of starter references, retaining source text and tables as editable notes.
- Added Bench reference editor under Administrator > Database management, using the same private records as Workshop.
- Added private reference image storage, ownership/path validation, one saved starter edition per owner, and photo-inclusive ZIP exports.
- Existing references and repair logs are preserved. Reference ZIP import and unified catalogue/workshop backup remain follow-up work.

### `0.14.0` / database `0.9.0` — 6 October 2026

- Added an isolated `/workshop/preview` route with device-local demonstration records and no production database calls.
- Added repair-log editing, compressed photo steps, editable circles/arrows/numbers, catalogue links, revision-aware saves and private live storage adapters at `/workshop`.
- Added downloadable A4 repair-report and workshop-guide PDFs and portable per-job ZIP exports.
- Added searchable bench references and private custom reference notes, with sources and review status.
- Added owner-only PostgreSQL tables, private image storage policies and a transactional save RPC. The Supabase workflow validates migrations before merge and applies them on main.
- Legacy catalogue backups still cover the catalogue only. Export workshop jobs and reference notes separately. Full catalogue restore is blocked when workshop records exist.
- AI interviewing, visual parts matching, full offline sync and automated workshop archive restore are follow-up work, not represented as active features.
- See `docs/workshop-preview.md` for preview behaviour, data portability and validation.

### `0.13.0` / database `0.8.0` — 28 August 2026

- Reorganised the Administrator portal around the part-request queue and grouped database-management tools.
- Added live approved-part and active-machine totals, Pending/Draft filters, request search, sorting and a bounded scrollable queue.
- Replaced the large server-mode panel with a compact status control while preserving confirmation safeguards.
- Displayed server mode in the global administrator navigation and consolidated all management links below the request queue.
- Allowed the Machine editor to be inspected in Standby mode while retaining read-only save protection.

### `0.12.5` / database `0.8.0` — 28 August 2026

- Replaced the plain Machine editor selection list with compact searchable thumbnail cards.
- Added machine identity, manufacturer/model/category, status and selected-state cues to each picker result.

### `0.12.4` / database `0.8.0` — 28 August 2026

- Renamed the administrator Machines page to Machine editor and linked its back action to Reference Data.
- Replaced the machine card list and modal with the same searchable picker and inline editor pattern used by Company editor.
- Preserved direct machine-profile edit links, image replacement, status, category and notes editing.

### `0.12.3` / database `0.8.0` — 28 August 2026

- Brought Machines into the same compact Reference Data pattern as Companies.
- Added one Machine editor button in the header and removed repeated editor links from machine rows.
- Separated machine search from the labelled Add Machine fields with a divider.

### `0.12.2` / database `0.8.0` — 28 August 2026

- Added a clear divider between Company search and the Add Company fields.
- Gave company roles and Supply Type dedicated, labelled space so the checkboxes remain aligned.
- Improved the Add Company form layout on narrow screens.

### `0.12.1` / database `0.8.0` — 28 August 2026

- Collapsed every Reference Data module into a compact header by default.
- Added accessible expand and collapse chevrons that reveal each module's controls and records on demand.

### `0.12.0` / database `0.8.0` — 28 August 2026

- Added one dedicated Company editor entry point to Reference Data.
- Added company search to both the Reference Data list and the full editor.
- Added full editing of company identity, roles, website, ordering information, notes, supply type, default supplier and active status.
- Removed inline company editing from the Reference Data scroll list.

### `0.11.2` / database `0.8.0` — 28 August 2026

- Added a direct Add to BOM control for every part in the “Consider ordering with” section while retaining links to each part's full details.

### `0.11.1` / database `0.8.0` — 26 August 2026

- Kept manufacturers and machines without linked approved parts visible but disabled in the dashboard filters.
- Replaced the Approved Parts manufacturer column with a compatible-machine count and up to two machine names.
- Collapsed unfiltered part and machine result lists into clear availability prompts to reduce dashboard clutter.
- Automatically clears retained manufacturer or machine filters when they no longer have approved parts.

### `0.11.0` / database `0.8.0` — 25 August 2026

- Added installation-specific Live, Standby and Maintenance server modes stored in `system_metadata`.
- Added database-enforced restrictive write policies for PartsDB business tables and all three image buckets.
- Added a persistent Standby read-only banner and disabled Add Part, editing, approval, bulk import and reference-data controls while locked.
- Added confirmed administrator controls for entering Maintenance mode, returning to Standby and explicitly setting a server Live.
- Kept searching, viewing, BOM use, backup export and portable ZIP validation available in Standby mode.
- Automatically returns a Maintenance-mode server to Standby after a portable backup import attempt.
- Keeps `site_mode` outside portable backup format version 4 so cloud restores cannot unlock a standby server.

### `0.10.0` — 25 August 2026

- Replaced JSON-only backup format version 3 with portable ZIP backup format version 4.
- Added database JSON, part images, request images and machine images to one downloadable archive.
- Added an application/database revision manifest, record and image counts, export report and SHA-256 checksums.
- Added complete archive and checksum validation before merge or full restore can begin.
- Restores Storage objects and image metadata, and downloads a completion report after import.
- Remaps missing cloud user references to the administrator performing a portable restore while continuing to exclude authentication accounts, passwords and server secrets.
- Added browser archive-size and safe-path protections for portable backup import.

### `0.9.5` — 25 August 2026

- Added Part Description to the Part Information card on part profiles.
- Added individual double-square copy buttons for Part Description and Manufacturer Part Number.
- Added brief copied confirmation beside the selected field.

### `0.9.4` — 25 August 2026

- Auto-fills the first preferred supplier from Part Manufacturer on Add Part.
- Keeps the first supplier part number synchronised with Manufacturer Part Number while typing.
- Stops synchronising each supplier field after the user manually edits it, preserving exceptions.
- Allows a manufacturer company to be selected as the first supplier even when it did not previously have a Supplier role.

### `0.9.3` — 25 August 2026

- Added an administrator-only Edit machine button to machine profile pages.
- Opens the selected machine directly in the existing administrator machine editor.

### `0.9.2` — 24 August 2026

- Added type-to-search machine selection to Add Part and administrator request review.
- Removed the requirement to select a machine manufacturer before searching for a machine.
- Automatically selects the linked manufacturer when a machine is chosen from search results.

### `0.9.1` — 24 August 2026

- Retained part search text and Manufacturer, Machine, Supply type and Category filters while viewing a part.
- Restored the previous parts-search scroll position when returning to the dashboard.
- Kept Clear filters as an explicit reset of the retained part-search state.

### `0.9.0` — 24 August 2026

- Added a browser-persistent BOM Cart available throughout a signed-in session.
- Added Add to BOM controls to part search results and part detail pages.
- Added live BOM quantity in the main navigation.
- Added editable quantities and line notes, individual removal and clear-cart confirmation.
- Added CSV export with part, preferred supplier, supply type and compatible-machine information.

### `0.8.1` — 24 August 2026

- Removed the inactive View History button from the pending requests panel.

### `0.8.0` — 24 August 2026

- Added pending-request checkboxes and a select-all-pending control to the administrator dashboard.
- Added confirmed bulk approval with progress and approved, skipped and failed results.
- Preserved the existing individual edit, approve and reject workflow.
- Kept duplicate protection active: high-confidence matches are skipped for individual administrator review.
- Bulk approval carries across categories, suppliers, machines, ordering groups and request images.

### `0.7.0` — 24 August 2026

- Replaced one-way “Consider ordering with” links with shared ordering groups.
- Made group relationships symmetric and transitive: linking to any member joins the complete group.
- Migrated existing commonly ordered links into connected groups and removed the obsolete relationship table.
- Added searchable checkbox selection limited to parts compatible with the selected machines.
- Applied group selection to Add Part, administrator request review and Edit Part.
- Updated part details and backup format version 3 for ordering groups.

### `0.6.3` — 21 August 2026

- Replaced the browser-dependent part-category multi-select with clear checkbox options.
- Applied the same category selection control to Add Part, administrator request review and Edit Part.

### `0.6.2` — 21 August 2026

- Restored multi-category selection when submitting an Add Part request.
- Restored category review and editing before an administrator approves a request.
- Restored multi-category assignment when an administrator edits an approved part.
- Ensured approved request categories are copied into the part-category relationships used by search.

### `0.6.1` — 21 August 2026

- Fixed the Add Part blank page caused by an invalid supply-type render reference.
- Restored the part-category filter and its database relationships on the parts search page.
- Added a visible patch revision so the deployed frontend can be identified reliably.

### `0.6.0` — 21 August 2026

- Added full administrator machine editing for company, name, optional model, category, notes and status.
- Added one compressed WebP image per machine with preview, replacement and removal in a dedicated storage bucket.
- Added administrator-managed machine categories and optional machine-category assignment.
- Added separate machine search by company, category, name and model on the main page.
- Added machine detail pages showing machine information, image and compatible parts.
- Added ranked duplicate detection during request approval using exact/partial part numbers, trigram description similarity and same-machine preference.
- Added match reasons, confidence scores, new-tab review links and a required override for high-confidence matches.
- Updated backup/export coverage for machine categories and machine image records.

### `0.5.0` — 20 August 2026

- Replaced separate manufacturer and supplier tables with one `companies` table and explicit Manufacturer, Supplier and Distributor roles.
- Added one unified Companies section to administrator Reference Data.
- Preserved manufacturer default-supplier selection while allowing one company to perform multiple roles.
- Updated machine, part and preferred-supplier relationships to reference companies.
- Replaced the bulk-import workbook with Companies and Machines sheets.
- Updated JSON backup and restore to format version 2 with companies and company roles.
- Intentionally resets catalogue and reference data while retaining authentication users and profiles.
- Removed the old manufacturer and supplier tables and updated all application queries to use companies directly.

### `0.4.0` — 20 August 2026

- Replaced hard-coded supply-type choices with one shared database-managed list.
- Updated Add Part, admin approval, part editing, supplier editing, search and bulk import to use supply-type codes while displaying editable names.
- Added supply-type usage counts and active/inactive status to Reference Data.
- Added safe deactivation: unused types can be disabled directly, while types in use require an active replacement.
- Added an administrator-only database operation that replaces all part, request and supplier references before deactivation.
- Added reactivation support and ensured new forms always select an active supply type.

### `0.3.0` — 20 August 2026

- Made Machine Name required and Machine Model optional.
- Backfilled missing machine names from existing model values.
- Removed the manufacturer/model uniqueness rule so different machines may share a model.
- Added case-insensitive manufacturer/name duplicate protection.
- Updated add-part, approval, reference-data, search and bulk-import paths to use the corrected machine identity.
- Added a separate machine name field to part requests while retaining the model for display and migration compatibility.

### `0.2.1` — 20 August 2026

- Fixed category relationship auditing for tables that use composite primary keys.
- Changed the audit trigger to derive record identifiers from each table's actual primary key columns.
- Added a deterministic fallback identifier for any audited table without a primary key.
- Restored adding, editing and removing part categories without a null `audit_log.record_id` failure.

### `0.2.0` — 20 August 2026

- Added formal application and database revision tracking.
- Added visible application/database revision information to the frontend.
- Replaced the informal known-issues list with a dependency-ordered delivery plan.
- Established the rule that completed work moves from the action plan into this Updates section.
