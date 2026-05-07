# Pokémon Player Collection Manager — Spec Package

Version: 0.1  
Status: Draft for MVP implementation  
Owner: Single-user personal project  
Primary user: The project owner  
Architecture decision: Local-first, static web app, no accounts

---

# Document 1 — Project Requirements Document

## 1. Project Summary

Pokémon Player Collection Manager is a local-first web app for competitive Pokémon TCG players who want to track playable cards they own without the clutter of collector-first collection tools.

The app allows the user to search Pokémon cards, filter by gameplay legality, add or remove owned quantities, view their collection grouped by playable card name, expand exact printings, and export/import their collection as a backup file.

The MVP is intentionally single-user and accountless. Data is stored locally in the browser, with JSON backup/export treated as a primary feature rather than an afterthought.

## 2. Core Product Positioning

### 2.1 One-sentence description

A local-first Pokémon TCG collection manager that helps a player quickly answer: “What playable cards do I own?”

### 2.2 Differentiation

Most Pokémon card collection tools are collector-first. They emphasize set completion, pricing, rarity, images, and marketplace behavior. This app is player-first. It emphasizes legality, owned playable quantity, card-name grouping, and fast add/remove workflows.

### 2.3 Product principle

The app should make tournament-prep and deck-building inventory checks faster, not prettier.

## 3. Problem Statement

Competitive Pokémon TCG players often own cards across multiple sets, finishes, and printings. Existing collection managers are often optimized for collectors rather than players. This creates friction when the user wants to know whether they own a playable card, how many copies they have, and which legal printings are available.

The user needs a simple tool that tracks owned cards locally, filters by Standard or Expanded legality, and shows playable card names first while preserving exact printing details underneath.

## 4. Project Goals

### 4.1 MVP goals

1. Allow the user to search cards from the Pokémon TCG API.
2. Allow filtering by format legality.
3. Allow the user to add and subtract exact card printings and finish types.
4. Store the collection locally in the browser.
5. Show the collection grouped by playable card name by default.
6. Provide an exact-printing view or expandable exact-printing details.
7. Make JSON backup/export and import a primary feature.
8. Host the app as a static website for free or near-free.

### 4.2 Success criteria

The MVP is successful when:

1. The app can be opened from a static URL.
2. The user can search for a card by name.
3. Search results can be filtered by Standard, Expanded, or All.
4. The user can add a card variant to their collection.
5. The user can subtract a card variant from their collection without going below zero.
6. The collection persists after page reload.
7. The collection view defaults to playable card name grouping.
8. The user can expand grouped cards to see exact printings and finish types.
9. The user can export a JSON backup.
10. The user can import a JSON backup.
11. The app warns the user when no backup exists or when many changes have occurred since the last backup.

## 5. Explicit Non-Goals for MVP

The following are excluded from MVP:

1. User accounts.
2. Cloud sync.
3. Supabase/Firebase/backend database.
4. Deck builder.
5. Deck legality validation.
6. Price tracking.
7. Marketplace links.
8. Social sharing.
9. Trading workflows.
10. Card scanning.
11. Barcode scanning.
12. OCR.
13. Mobile native app.
14. Multi-user collections.
15. Condition tracking.
16. Language tracking.
17. Rarity completion tracking.
18. Binder pages.
19. Wishlist management.
20. Automated import from third-party collection sites.

These may be revisited only after the MVP is functionally useful.

## 6. Scope Control Rules

1. If a proposed feature does not help answer “what playable cards do I own?”, defer it.
2. If a proposed feature requires accounts, server persistence, payment, or backend deployment, defer it.
3. If a proposed feature helps collectors more than players, defer it.
4. If a proposed feature increases data-loss risk, it must include backup/recovery handling.
5. If the app cannot yet export/import safely, no optional feature should be added.

## 7. Target User

### 7.1 Primary user

The project owner.

### 7.2 User context

The primary user may be tired, distracted, preparing for a tournament, checking deck inventory quickly, or trying to avoid collector-focused clutter. The app should assume the user values speed and clarity over exhaustive metadata.

### 7.3 Primary user need

The user needs to know whether they own playable cards, in what quantity, and in which exact printings or finishes.

## 8. User Stories

### 8.1 Search and filter

As a player, I want to search for a card by name so I can quickly find a card I may own.

As a player, I want to filter cards by Standard or Expanded legality so I do not waste time reviewing irrelevant cards.

As a player, I want to switch between text and image views so I can choose speed or visual confirmation.

### 8.2 Add and remove cards

As a player, I want clear add and subtract buttons so I can update my collection quickly.

As a player, I want finish-specific buttons so I can track normal, holofoil, and reverse holofoil versions separately.

As a player, I want the current owned quantity visible in search results so I do not accidentally over-add or lose track.

### 8.3 Collection view

As a player, I want my collection grouped by playable card name so I can see total playable quantity first.

As a player, I want to expand a card to view exact printings so I can locate or verify specific versions.

As a player, I want an exact-printing toggle so I can inspect my inventory at a granular level.

### 8.4 Backup and recovery

As a player, I want to export my collection to JSON so I can back it up manually.

As a player, I want to import a JSON backup so I can restore or move my collection.

As a player, I want backup warnings so I do not forget that local storage can be lost.

## 9. Functional Requirements

## 9.1 Search

### FR-SEARCH-001 — Card name search

The app shall provide a text input for card-name search.

Acceptance criteria:

1. Search does not run until at least 3 characters are entered.
2. Search waits for a debounce interval before calling the API.
3. Search results update after the debounce interval.
4. Repeating the same query should use cached results when available.
5. Empty search clears results.

### FR-SEARCH-002 — Format filter

The app shall provide a format filter with these options:

1. Standard
2. Expanded
3. All

Acceptance criteria:

1. Standard displays cards considered Standard legal by API legality data.
2. Expanded displays cards considered Expanded legal by API legality data.
3. All displays cards regardless of legality.
4. The selected filter is visible at all times.

### FR-SEARCH-003 — Optional type filter

The app should support a simple card type filter if it does not delay the MVP:

1. Pokémon
2. Trainer
3. Energy
4. All

Acceptance criteria:

1. Type filtering narrows results.
2. Type filtering does not replace format filtering.
3. If omitted from MVP, the app remains valid.

### FR-SEARCH-004 — Search result caching

The app shall cache recent API search results locally during the session or in persistent browser storage.

Acceptance criteria:

1. Identical search parameters should not repeatedly call the API.
2. Cached results should be invalidated manually only if the user refreshes cache or storage is cleared.
3. Cache failures must not corrupt collection data.

## 9.2 Search Result Display

### FR-DISPLAY-001 — Text view

The app shall provide a text-first result view.

Each result should show:

1. Card name.
2. Set name.
3. Set code or set ID.
4. Card number.
5. Regulation mark when available.
6. Standard legality.
7. Expanded legality.
8. Owned quantity summary.
9. Finish-specific add/remove controls.

Acceptance criteria:

1. Text view is fast to scan.
2. Text view remains usable on mobile width.
3. Text view is the default MVP view.

### FR-DISPLAY-002 — Image view

The app should provide an image-based result view.

Acceptance criteria:

1. Image view shows card image when available.
2. Image loading failure does not break the result row.
3. Add/remove controls remain visible and usable.

### FR-DISPLAY-003 — Owned quantity display

The app shall show how many copies of each card result are already owned.

Acceptance criteria:

1. Quantity updates immediately after add/remove.
2. Quantity reflects the selected exact printing and finish where applicable.
3. Grouped total may be shown separately from exact-printing total.

## 9.3 Add and Remove Logic

### FR-COLLECT-001 — Add card variant

The app shall allow the user to add one copy of a specific card variant.

A variant is defined as:

1. cardId
2. finishType

Acceptance criteria:

1. If the variant does not exist in the collection, create it with quantity 1.
2. If the variant exists, increment quantity by 1.
3. The collection saves immediately after the change.
4. The UI updates immediately.

### FR-COLLECT-002 — Remove card variant

The app shall allow the user to subtract one copy of a specific card variant.

Acceptance criteria:

1. If quantity is greater than 1, decrement by 1.
2. If quantity is 1, remove the item or set quantity to 0 according to implementation decision.
3. Quantity may never go below 0.
4. Remove controls are disabled when quantity is 0.

Implementation decision for MVP:

When quantity reaches 0, delete the item from active collection storage.

### FR-COLLECT-003 — Finish types

The app shall support finish-specific collection tracking.

Initial finish types:

1. normal
2. holofoil
3. reverseHolofoil

Optional later finish types:

1. firstEditionNormal
2. firstEditionHolofoil
3. other
4. unknown

MVP rule:

Only show finish buttons that can reasonably be derived from available card data. Do not include manual override in MVP.

## 9.4 Collection View

### FR-COLVIEW-001 — Default grouped view

The collection view shall default to playable card name grouping.

Acceptance criteria:

1. Cards are sorted alphabetically by playable card name.
2. Each grouped row shows total owned quantity.
3. Each grouped row can be expanded to exact printings.
4. Exact printings show set, number, regulation mark, finish type, and quantity.

### FR-COLVIEW-002 — Exact-printing view toggle

The collection view shall provide a toggle to show exact printings as the primary view.

Acceptance criteria:

1. Toggle changes between grouped view and exact-printing view.
2. Exact-printing view is sorted by card name, then set, then number, then finish type.
3. Toggle state does not corrupt collection data.

### FR-COLVIEW-003 — Collection search and filters

The collection view shall provide a collection search input.

Filters should include:

1. Name search.
2. Format legality.
3. Optional card type.

Acceptance criteria:

1. Default state shows all owned cards alphabetically.
2. Search narrows collection display.
3. Filters operate on locally stored collection data.

## 9.5 Local Persistence

### FR-STORAGE-001 — IndexedDB storage

The app shall use IndexedDB or a library wrapper around IndexedDB for persistent local collection storage.

Acceptance criteria:

1. Collection persists after page reload.
2. Collection persists after browser restart under normal storage conditions.
3. Collection storage does not depend on remote server persistence.
4. Storage failure displays a user-visible error.

### FR-STORAGE-002 — Stored metadata snapshot

When a card is added, the app shall store a card metadata snapshot.

Required fields:

1. cardId
2. name
3. setId
4. setName
5. number
6. regulationMark
7. legalities
8. finishType
9. quantity
10. imageSmall
11. imageLarge
12. updatedAt
13. createdAt

Acceptance criteria:

1. Collection remains viewable even if the API is unavailable.
2. Missing optional API fields do not prevent storage.
3. Import/export includes the stored snapshot.

## 9.6 Backup, Export, and Import

### FR-BACKUP-001 — Export JSON

The app shall allow the user to export the collection as a JSON file.

Acceptance criteria:

1. Export includes schemaVersion.
2. Export includes exportedAt timestamp.
3. Export includes all collection items.
4. Export filename includes app name and date.
5. Export does not require a backend.

Recommended filename pattern:

pokemon-player-collection-backup-YYYY-MM-DD.json

### FR-BACKUP-002 — Import JSON

The app shall allow the user to import a JSON backup file.

Acceptance criteria:

1. App validates that the file appears to be a compatible backup.
2. App validates schemaVersion.
3. App shows import summary before applying changes.
4. App supports merge import.
5. App supports replace import.
6. App warns before replace import.
7. App does not silently overwrite data.

### FR-BACKUP-003 — Merge import

Merge import shall combine imported data with current collection data.

Acceptance criteria:

1. Same cardId + finishType rows are merged.
2. Quantities are added together.
3. New rows are added.
4. Invalid rows are skipped with a visible warning.

### FR-BACKUP-004 — Replace import

Replace import shall replace the current collection with imported data.

Acceptance criteria:

1. User must confirm before replacing.
2. App recommends exporting current collection first.
3. Replace does not proceed if import validation fails.

### FR-BACKUP-005 — Backup status and warnings

The app shall show backup status.

Acceptance criteria:

1. If no backup has ever been exported, show “No backup exported yet.”
2. Show last export date if available.
3. Track meaningful changes since last backup.
4. Warn after a configurable number of changes since last backup.
5. Backup warning does not block normal app use.

Recommended MVP warning threshold:

10 add/remove changes since last backup.

## 10. Data Model

## 10.1 Collection item

```json
{
  "id": "local-generated-id",
  "cardId": "sv1-123",
  "name": "Example Card",
  "normalizedName": "example card",
  "setId": "sv1",
  "setName": "Scarlet & Violet",
  "number": "123",
  "regulationMark": "G",
  "legalities": {
    "standard": "Legal",
    "expanded": "Legal",
    "unlimited": "Legal"
  },
  "finishType": "reverseHolofoil",
  "quantity": 2,
  "imageSmall": "https://example.com/small.png",
  "imageLarge": "https://example.com/large.png",
  "createdAt": "2026-05-07T00:00:00.000Z",
  "updatedAt": "2026-05-07T00:00:00.000Z"
}
```

## 10.2 Export file

```json
{
  "app": "pokemon-player-collection-manager",
  "schemaVersion": 1,
  "exportedAt": "2026-05-07T00:00:00.000Z",
  "collectionName": "My Collection",
  "itemCount": 1,
  "items": []
}
```

## 10.3 Unique key

The unique collection key shall be:

```text
cardId + finishType
```

This preserves exact printing and finish ownership.

## 10.4 Grouping key

The default collection grouping key shall be:

```text
normalizedName
```

This supports player-first grouping by playable card name.

Known limitation:

Some cards may share a name but have different text or gameplay relevance. MVP accepts this limitation and preserves exact printings underneath.

## 11. Application Logic Flow

## 11.1 Four-part core flow

### Part 1 — Search and filter

1. User enters card name.
2. User chooses format filter.
3. App waits for debounce.
4. App checks local search cache.
5. App calls Pokémon TCG API if no cached result exists.
6. App receives card results.
7. App filters and normalizes display data.

### Part 2 — Display results

1. App renders text or image result view.
2. Each result shows legality, set, number, regulation mark, and owned quantity.
3. App determines available finish buttons.
4. Each available finish shows add/remove controls.

### Part 3 — Modify collection

1. User clicks add or remove.
2. App identifies cardId and finishType.
3. App updates IndexedDB.
4. App updates in-memory state.
5. App increments unsaved-change count for backup warning.
6. UI refreshes visible quantities.

### Part 4 — View and backup collection

1. User opens collection view.
2. App loads collection from IndexedDB.
3. App groups cards by normalizedName by default.
4. User can expand grouped rows or toggle exact-printing view.
5. User can export JSON backup.
6. User can import JSON backup using merge or replace.

## 12. UI Requirements

## 12.1 Main navigation

MVP navigation should include:

1. Search
2. Collection
3. Backup / Import
4. Settings / About, optional

## 12.2 Search page

Required elements:

1. Search input.
2. Format filter.
3. View toggle: Text / Image.
4. Result list.
5. Loading state.
6. Empty state.
7. Error state.

## 12.3 Collection page

Required elements:

1. Collection search input.
2. Grouped/exact toggle.
3. Format filter.
4. Alphabetical list.
5. Expandable rows.
6. Total item count.
7. Empty collection state.

## 12.4 Backup page or backup panel

Required elements:

1. Last backup date.
2. Changes since backup.
3. Export button.
4. Import file input.
5. Merge import option.
6. Replace import option.
7. Validation summary.
8. Confirmation warning for replace.

## 13. Error Handling Requirements

## 13.1 API errors

If the Pokémon TCG API is unavailable, rate-limited, or returns an error:

1. Show a clear error message.
2. Do not clear the user’s collection.
3. Keep collection view usable.
4. Suggest trying again later.

## 13.2 Storage errors

If IndexedDB fails:

1. Show a clear error message.
2. Warn that collection changes may not save.
3. Do not pretend the save succeeded.

## 13.3 Import errors

If import fails:

1. Do not change current collection.
2. Explain why the import failed.
3. Show invalid field or schema issue when possible.

## 13.4 Image errors

If card image fails:

1. Show text metadata.
2. Preserve add/remove controls.
3. Do not remove result row.

## 14. Performance Requirements

1. Search input must be debounced.
2. App should avoid duplicate API calls for identical queries.
3. Collection view should remain responsive with at least 5,000 collection rows.
4. Initial load should not require fetching the entire Pokémon TCG database.
5. Image view should lazy-load images where possible.
6. Text view should remain the fastest view.

## 15. Privacy and Security Requirements

1. No accounts in MVP.
2. No backend storage in MVP.
3. No API key should be placed in public client-side code.
4. Collection data remains local unless manually exported by the user.
5. Exported JSON may contain inventory information and should be treated as user-controlled data.
6. The app should not send collection data to external services.

## 16. Hosting Requirements

The MVP should be hostable as a static site.

Acceptable hosting options:

1. GitHub Pages.
2. Netlify free tier.
3. Vercel free tier.
4. Local file or local dev server during development.

Preferred MVP path:

Static hosting with GitHub Pages or Netlify.

## 17. API Integration Requirements

## 17.1 API source

The app shall use the Pokémon TCG API for card search and card metadata.

## 17.2 API usage rules

1. Use unauthenticated requests for MVP unless rate limits become a blocker.
2. Do not expose a secret API key in frontend code.
3. Debounce search requests.
4. Cache repeated search results.
5. Store card snapshots in collection data.
6. Treat remote API data as helpful but not required to render already-owned collection entries.

## 18. Known Risks

## 18.1 Data loss risk

Because the app is local-first, browser data can be cleared or lost.

Mitigation:

1. Export/import is a primary feature.
2. Backup warnings are required.
3. Last backup date is visible.

## 18.2 API rate limit risk

Unauthenticated API usage has lower limits.

Mitigation:

1. Debounce search.
2. Cache results.
3. Avoid calling API on every keystroke.
4. Consider a serverless proxy only after MVP if needed.

## 18.3 Legality accuracy risk

Legality can be more complex than regulation mark alone.

Mitigation:

1. Trust API legality fields for MVP.
2. Show regulation mark as metadata, not the only legality source.
3. Preserve exact card metadata.

## 18.4 Finish availability risk

Finish availability may not always be perfectly inferable from API data.

Mitigation:

1. Show only supported inferred finish types in MVP.
2. Avoid manual override until the core system is stable.
3. Log or display unknown finish situations later if needed.

## 19. Edge Cases

| Edge Case | MVP Decision |
|---|---|
| User searches fewer than 3 characters | Do not call API |
| API returns no results | Show empty state |
| API rate limit hit | Show retry/error message |
| API is down | Existing collection remains viewable |
| Card has no regulation mark | Display blank or “None” |
| Card legality missing | Treat as unknown unless All filter is selected |
| Card image missing | Show text-only fallback |
| Finish type cannot be inferred | Do not show unsupported finish button |
| User subtracts from zero | Disable subtract or block action |
| Quantity reaches zero | Remove row from active collection |
| User imports duplicate rows | Merge by cardId + finishType |
| User imports invalid JSON | Reject without changing collection |
| User imports old schema | Reject or migrate if migration exists |
| User replaces collection | Require confirmation |
| Browser storage cleared | User must restore from JSON backup |
| Same card name across printings | Group by normalizedName, preserve printings underneath |
| Same name but functionally different card | MVP accepts grouping limitation |
| Very large collection | Use IndexedDB and efficient rendering |

## 20. Open Questions

These should be answered before implementation or during early prototype testing:

1. Should the search results default to Standard, Expanded, or All?
2. Should text view or image view be the default? Current recommendation: text view.
3. Should zero-quantity rows be deleted or preserved? Current decision: delete.
4. Should import merge add quantities or take the higher quantity? Current decision: add quantities.
5. Should backup reminders trigger after 10 changes, 25 changes, or daily? Current recommendation: 10 changes.
6. Should exact-printing view be a toggle, expandable rows, or both? Current decision: both if simple; expandable rows first if not.
7. Should card grouping use name only or a more sophisticated functional identity? Current MVP decision: name only.


---

# Spec-Driven Development Operating Rules

## Rule 1 — Spec before code

No implementation work should begin until the current task maps to a PRD requirement and a task-list item.

## Rule 2 — Acceptance criteria before implementation

Every feature must have acceptance criteria before coding begins.

## Rule 3 — Non-goals are binding

Excluded MVP features should not be added casually. If a non-goal becomes necessary, update the PRD first.

## Rule 4 — Validation is part of the feature

A feature is not complete until its validation steps pass.

## Rule 5 — Backup is core infrastructure

Because the app is local-first, backup/export is not a nice-to-have. It is part of the minimum viable product.

## Rule 6 — Prefer boring implementation

Use simple, inspectable logic over clever abstractions. The app should be understandable by the project owner and maintainable with AI coding assistance.

## Rule 7 — Protect future-you

Design for the tired user who needs a quick answer and a safe recovery path, not the ideal user who remembers to do everything correctly.