---

# Document 2 — Task List

## Task List Overview

This task list converts the PRD into implementation steps. Tasks are ordered to minimize complexity and prevent premature polish.

Each task includes:

1. Objective.
2. Dependencies.
3. Implementation notes.
4. Definition of done.

## Phase 0 — Project Setup

### TASK-000 — Confirm MVP scope

Objective:

Lock the MVP scope before coding.

Dependencies:

None.

Implementation notes:

Confirm that MVP excludes accounts, backend persistence, deck builder, pricing, scanner features, and cloud sync.

Definition of done:

1. README includes MVP goals.
2. README includes non-goals.
3. README includes architecture decision: local-first static web app.

### TASK-001 — Initialize project

Objective:

Create the web app project.

Dependencies:

TASK-000.

Implementation notes:

Recommended options:

1. Vite + React + TypeScript.
2. Plain HTML/CSS/TypeScript if minimizing framework complexity.

Recommended MVP choice:

Vite + React + TypeScript.

Definition of done:

1. Project runs locally.
2. Project builds successfully.
3. Basic page renders.
4. Git repository initialized.

### TASK-002 — Add project structure

Objective:

Create clear folders for app logic.

Dependencies:

TASK-001.

Recommended structure:

```text
src/
  components/
  pages/
  services/
    pokemonApi.ts
    collectionStorage.ts
    backupService.ts
  models/
    card.ts
    collection.ts
    backup.ts
  utils/
    normalize.ts
    legality.ts
    finishTypes.ts
  tests/
```

Definition of done:

1. Folder structure exists.
2. Empty service/model files exist.
3. App still builds.

## Phase 1 — Data Models and Core Types

### TASK-100 — Define card API models

Objective:

Create TypeScript interfaces for the subset of Pokémon TCG API card data used by the app.

Dependencies:

TASK-002.

Definition of done:

1. Card model includes id, name, set, number, regulationMark, legalities, images, and relevant pricing/finish hint fields.
2. App compiles with strict typing.

### TASK-101 — Define collection item model

Objective:

Create the internal CollectionItem type.

Dependencies:

TASK-100.

Definition of done:

1. CollectionItem includes cardId, name, normalizedName, setId, setName, number, regulationMark, legalities, finishType, quantity, image URLs, createdAt, updatedAt.
2. Unique key helper exists for cardId + finishType.

### TASK-102 — Define backup schema

Objective:

Create the export/import JSON schema.

Dependencies:

TASK-101.

Definition of done:

1. Backup object includes app, schemaVersion, exportedAt, collectionName, itemCount, items.
2. Schema version constant exists.
3. Validation helper stub exists.

## Phase 2 — Pokémon TCG API Integration

### TASK-200 — Build API search service

Objective:

Implement card-name search against the Pokémon TCG API.

Dependencies:

TASK-100.

Definition of done:

1. Search function accepts query and format filter.
2. Search returns normalized card results.
3. API errors are caught and returned safely.
4. No API key is hardcoded.

### TASK-201 — Add search debounce

Objective:

Prevent API calls on every keystroke.

Dependencies:

TASK-200.

Definition of done:

1. Search waits before firing.
2. Search does not run for fewer than 3 characters.
3. Rapid typing produces a single final search call.

### TASK-202 — Add result caching

Objective:

Prevent duplicate API calls for identical queries.

Dependencies:

TASK-200.

Definition of done:

1. Cache key includes query and filter values.
2. Repeating a query returns cached results.
3. Cache failure does not break search.

### TASK-203 — Implement legality filtering helper

Objective:

Centralize Standard/Expanded/All filter logic.

Dependencies:

TASK-100.

Definition of done:

1. Helper correctly handles Standard.
2. Helper correctly handles Expanded.
3. Helper correctly handles All.
4. Missing legality is handled safely.

### TASK-204 — Implement finish type helper

Objective:

Infer available finish buttons from card data.

Dependencies:

TASK-100.

Definition of done:

1. Helper returns normal when normal finish is supported or inferred.
2. Helper returns holofoil when holofoil finish is supported or inferred.
3. Helper returns reverseHolofoil when reverse holofoil finish is supported or inferred.
4. Helper returns no unsupported manual override in MVP.

## Phase 3 — Local Storage

### TASK-300 — Set up IndexedDB wrapper

Objective:

Create persistent local collection storage.

Dependencies:

TASK-101.

Implementation notes:

Use native IndexedDB or a small wrapper library.

Definition of done:

1. App can open database.
2. App can read all collection items.
3. App can save collection item.
4. App can delete collection item.
5. Storage errors are handled.

### TASK-301 — Add collection mutation service

Objective:

Implement add/remove logic.

Dependencies:

TASK-300.

Definition of done:

1. Add creates new row if missing.
2. Add increments quantity if existing.
3. Remove decrements quantity.
4. Remove deletes row at zero.
5. Quantity never goes below zero.

### TASK-302 — Add backup status tracking

Objective:

Track last backup date and changes since backup.

Dependencies:

TASK-300.

Definition of done:

1. App stores lastBackupAt.
2. App stores changesSinceBackup.
3. Add/remove increments changesSinceBackup.
4. Export resets changesSinceBackup.

## Phase 4 — Search UI

### TASK-400 — Build search page layout

Objective:

Create the card search interface.

Dependencies:

TASK-200, TASK-201.

Definition of done:

1. Search input exists.
2. Format filter exists.
3. View toggle exists.
4. Results area exists.
5. Loading, empty, and error states exist.

### TASK-401 — Build text result component

Objective:

Display card search results in text-first format.

Dependencies:

TASK-400, TASK-203, TASK-204.

Definition of done:

1. Result shows name, set, number, regulation mark, and legality.
2. Result shows owned quantity.
3. Result shows finish-specific add/remove controls.
4. Add/remove updates collection.

### TASK-402 — Build image result component

Objective:

Display card search results with images.

Dependencies:

TASK-401.

Definition of done:

1. Image view renders card image when available.
2. Missing image falls back gracefully.
3. Add/remove controls remain usable.

### TASK-403 — Sync search result quantities

Objective:

Ensure search results reflect current collection quantities.

Dependencies:

TASK-301, TASK-401.

Definition of done:

1. Quantity updates immediately after add/remove.
2. Quantity persists after reload.
3. Quantity is accurate per exact printing and finish type.

## Phase 5 — Collection UI

### TASK-500 — Build collection page layout

Objective:

Create the collection viewing interface.

Dependencies:

TASK-300.

Definition of done:

1. Collection page loads local collection.
2. Empty state exists.
3. Collection search input exists.
4. Grouped/exact toggle exists.
5. Format filter exists.

### TASK-501 — Implement grouped playable-card view

Objective:

Show collection grouped by playable card name.

Dependencies:

TASK-500.

Definition of done:

1. Cards group by normalizedName.
2. Groups sort alphabetically.
3. Group shows total owned quantity.
4. Group can expand to exact printings.

### TASK-502 — Implement exact-printing view

Objective:

Show each exact printing and finish as its own row.

Dependencies:

TASK-500.

Definition of done:

1. Rows sort by name, set, number, finish.
2. Rows show quantity.
3. Rows support add/remove or link back to mutation controls.

### TASK-503 — Implement collection filters

Objective:

Allow filtering of owned collection.

Dependencies:

TASK-501, TASK-502.

Definition of done:

1. Name search filters collection.
2. Standard filter works on local legalities.
3. Expanded filter works on local legalities.
4. All filter shows all collection items.

## Phase 6 — Backup and Import

### TASK-600 — Build export service

Objective:

Create downloadable JSON backup.

Dependencies:

TASK-102, TASK-300.

Definition of done:

1. Export file contains schemaVersion.
2. Export file contains all collection items.
3. Export filename includes date.
4. Export resets backup status.

### TASK-601 — Build import validation service

Objective:

Validate imported backup files before applying changes.

Dependencies:

TASK-102.

Definition of done:

1. Invalid JSON is rejected.
2. Wrong app identifier is rejected or warned.
3. Unsupported schema version is rejected unless migration exists.
4. Invalid item rows are identified.
5. Validation summary is generated.

### TASK-602 — Build import UI

Objective:

Let user select and preview backup import.

Dependencies:

TASK-601.

Definition of done:

1. File input exists.
2. Validation result is shown.
3. Merge option exists.
4. Replace option exists.
5. Replace shows confirmation warning.

### TASK-603 — Implement merge import

Objective:

Merge imported backup into current collection.

Dependencies:

TASK-601, TASK-602.

Definition of done:

1. Same cardId + finishType quantities are added.
2. New items are inserted.
3. Invalid rows are skipped.
4. Summary of changes is shown.

### TASK-604 — Implement replace import

Objective:

Replace current collection with imported backup.

Dependencies:

TASK-601, TASK-602.

Definition of done:

1. Current collection is not replaced until confirmed.
2. Replacement clears old collection.
3. Imported collection is saved.
4. Summary is shown after replace.

### TASK-605 — Build backup warning banner

Objective:

Make backup status visible.

Dependencies:

TASK-302, TASK-600.

Definition of done:

1. No-backup warning appears when appropriate.
2. Changes-since-backup warning appears after threshold.
3. Warning includes export action.
4. Warning can be dismissed temporarily but not permanently hidden without backup.

## Phase 7 — Styling, Accessibility, and Usability

### TASK-700 — Apply basic responsive layout

Objective:

Make the app usable on desktop and mobile browser widths.

Dependencies:

TASK-400, TASK-500, TASK-602.

Definition of done:

1. Search page works on mobile width.
2. Collection page works on mobile width.
3. Buttons are large enough to tap.
4. Text does not overflow major containers.

### TASK-701 — Improve button clarity

Objective:

Make add/remove actions obvious and low-friction.

Dependencies:

TASK-401, TASK-502.

Definition of done:

1. Add buttons are clearly labeled.
2. Remove buttons are clearly labeled.
3. Finish type is visible near each button.
4. Disabled remove state is obvious.

### TASK-702 — Add accessible labels

Objective:

Improve keyboard and screen-reader usability.

Dependencies:

TASK-700.

Definition of done:

1. Inputs have labels.
2. Buttons have accessible names.
3. Interactive controls are keyboard reachable.
4. Visible focus state exists.

## Phase 8 — Testing and Validation

### TASK-800 — Add unit tests for pure logic

Objective:

Test helpers and services.

Dependencies:

TASK-101 through TASK-204.

Definition of done:

1. Tests exist for normalization.
2. Tests exist for legality filtering.
3. Tests exist for finish type inference.
4. Tests exist for collection add/remove logic.
5. Tests exist for backup validation.

### TASK-801 — Add integration tests for storage

Objective:

Test IndexedDB workflows.

Dependencies:

TASK-300, TASK-301.

Definition of done:

1. Save and load item test passes.
2. Add/remove mutation test passes.
3. Delete-at-zero test passes.
4. Storage error path is covered where practical.

### TASK-802 — Add manual validation checklist

Objective:

Create repeatable validation steps.

Dependencies:

All major MVP features.

Definition of done:

1. Checklist exists.
2. Checklist covers search, add/remove, collection view, export, import, reload persistence, and API failure behavior.

## Phase 9 — Static Deployment

### TASK-900 — Build production static site

Objective:

Confirm app can be built as static assets.

Dependencies:

TASK-800, TASK-802.

Definition of done:

1. Production build succeeds.
2. Static output can be served locally.
3. App works after production build.

### TASK-901 — Deploy to static host

Objective:

Publish MVP online.

Dependencies:

TASK-900.

Definition of done:

1. App is accessible from a URL.
2. Search works from hosted app.
3. IndexedDB persistence works on hosted app.
4. Export/import works on hosted app.

### TASK-902 — Create release notes

Objective:

Document MVP release.

Dependencies:

TASK-901.

Definition of done:

1. Version number assigned.
2. Known limitations listed.
3. Backup warning included in notes.
4. Future features deferred.

---