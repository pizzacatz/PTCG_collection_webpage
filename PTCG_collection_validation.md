# Document 3 — Validation Document

## 1. Validation Purpose

This document defines how to verify that Pokémon Player Collection Manager meets its MVP requirements without accidentally validating out-of-scope features.

Validation focuses on:

1. Card search.
2. Legality filtering.
3. Add/remove collection logic.
4. Local persistence.
5. Grouped and exact collection views.
6. Backup/export/import.
7. Data-loss prevention warnings.
8. Static hosting functionality.

## 2. Validation Philosophy

The app is not valid because it looks polished. The app is valid when it reliably helps the user answer:

“What playable cards do I own, and can I recover my collection if local browser storage is lost?”

## 3. Validation Environments

Test in at least:

1. Local development environment.
2. Production build served locally.
3. Hosted static site.
4. Current primary desktop browser.
5. Current primary mobile browser if practical.

## 4. Test Data

Create a small representative test collection containing:

1. A Standard-legal Pokémon.
2. A Standard-legal Trainer.
3. A Standard-legal Energy.
4. An Expanded-only or non-Standard card.
5. A card with normal finish.
6. A card with holofoil finish.
7. A card with reverse holofoil finish.
8. Multiple printings of the same card name.
9. At least one card with missing or unusual metadata if available.

Example conceptual test cases:

1. Boss’s Orders with multiple printings.
2. Professor’s Research with multiple printings.
3. Basic Energy.
4. A card with older regulation mark.
5. A card with current regulation mark.

Specific cards may change over time, so the validation should focus on behavior rather than fixed names.

## 5. Manual Acceptance Test Suite

## TEST-SEARCH-001 — Search waits for sufficient input

Steps:

1. Open app.
2. Enter 1 character in search.
3. Enter 2 characters in search.
4. Enter 3 characters in search.

Expected result:

1. No API search happens for 1 character.
2. No API search happens for 2 characters.
3. Search starts after 3 characters and debounce delay.

Pass/fail:

Pass only if short searches do not call API.

## TEST-SEARCH-002 — Search returns readable results

Steps:

1. Search for a known Pokémon TCG card name.
2. Wait for results.
3. Inspect text view.

Expected result:

Each result displays:

1. Name.
2. Set.
3. Number.
4. Legality.
5. Owned quantity.
6. Add/remove controls.

## TEST-SEARCH-003 — Standard filter works

Steps:

1. Select Standard filter.
2. Search for a broad card name.
3. Inspect results.

Expected result:

Results are limited according to Standard legality data.

## TEST-SEARCH-004 — Expanded filter works

Steps:

1. Select Expanded filter.
2. Search for a broad card name.
3. Inspect results.

Expected result:

Results are limited according to Expanded legality data.

## TEST-SEARCH-005 — All filter works

Steps:

1. Select All filter.
2. Search for a broad card name.
3. Inspect results.

Expected result:

Results are not excluded solely because they are not Standard or Expanded legal.

## TEST-COLLECT-001 — Add new card variant

Steps:

1. Search for a card.
2. Choose one finish type.
3. Click add once.

Expected result:

1. Quantity becomes 1.
2. Collection storage contains the item.
3. Quantity remains after reload.

## TEST-COLLECT-002 — Increment existing card variant

Steps:

1. Add the same card variant twice.
2. Check quantity.

Expected result:

Quantity becomes 2.

## TEST-COLLECT-003 — Remove card variant

Steps:

1. Add a card variant twice.
2. Remove it once.

Expected result:

Quantity becomes 1.

## TEST-COLLECT-004 — Delete at zero

Steps:

1. Add a card variant once.
2. Remove it once.
3. Open collection view.

Expected result:

1. Quantity does not go below zero.
2. Item is removed from active collection view.

## TEST-COLLECT-005 — Remove below zero blocked

Steps:

1. Find a card variant with quantity 0.
2. Attempt to remove it.

Expected result:

Remove is disabled or blocked. Quantity remains 0.

## TEST-COLVIEW-001 — Grouped view default

Steps:

1. Add multiple printings of the same card name.
2. Open collection view.

Expected result:

1. One grouped row appears for the playable card name.
2. Total quantity equals sum of exact printings.
3. Row is alphabetically sorted.

## TEST-COLVIEW-002 — Expand grouped row

Steps:

1. Open grouped collection view.
2. Expand a grouped card.

Expected result:

Exact printings appear underneath with set, number, finish, and quantity.

## TEST-COLVIEW-003 — Exact-printing toggle

Steps:

1. Open collection view.
2. Switch to exact-printing view.

Expected result:

Each cardId + finishType appears as its own row.

## TEST-COLVIEW-004 — Collection search

Steps:

1. Add several cards.
2. Search within collection for one card name.

Expected result:

Only matching owned cards are shown.

## TEST-BACKUP-001 — No-backup warning

Steps:

1. Use a fresh app state.
2. Add one card.
3. Check backup status.

Expected result:

App warns that no backup has been exported.

## TEST-BACKUP-002 — Export backup

Steps:

1. Add at least two card variants.
2. Click export backup.
3. Open downloaded JSON file.

Expected result:

1. File downloads successfully.
2. File includes app identifier.
3. File includes schemaVersion.
4. File includes exportedAt.
5. File includes all collection items.
6. Backup status updates.

## TEST-BACKUP-003 — Changes since backup warning

Steps:

1. Export backup.
2. Make enough add/remove changes to hit warning threshold.
3. Observe backup status.

Expected result:

App warns that changes have occurred since last backup.

## TEST-IMPORT-001 — Reject invalid JSON

Steps:

1. Create or select invalid JSON file.
2. Attempt import.

Expected result:

1. Import is rejected.
2. Current collection is unchanged.
3. Error message is visible.

## TEST-IMPORT-002 — Reject incompatible backup

Steps:

1. Import valid JSON that does not match app backup structure.

Expected result:

1. Import is rejected or strongly warned.
2. Current collection is unchanged unless user explicitly confirms supported migration.

## TEST-IMPORT-003 — Merge import

Steps:

1. Create collection with one card quantity 1.
2. Import backup containing same cardId + finishType quantity 2.
3. Choose merge.

Expected result:

Quantity becomes 3.

## TEST-IMPORT-004 — Replace import

Steps:

1. Create collection A.
2. Import collection B.
3. Choose replace.
4. Confirm warning.

Expected result:

Collection A is removed and collection B becomes active.

## TEST-PERSIST-001 — Reload persistence

Steps:

1. Add several cards.
2. Refresh page.
3. Open collection view.

Expected result:

Collection remains available.

## TEST-PERSIST-002 — Browser restart persistence

Steps:

1. Add cards.
2. Close browser.
3. Reopen browser and app.

Expected result:

Collection remains available under normal browser storage conditions.

## TEST-ERROR-001 — API failure does not damage collection

Steps:

1. Add cards to collection.
2. Simulate API failure or disconnect network.
3. Open collection view.

Expected result:

1. Search may fail gracefully.
2. Existing collection remains visible.
3. No collection data is deleted.

## TEST-ERROR-002 — Image failure fallback

Steps:

1. Simulate missing or blocked card image.
2. Open result or collection view.

Expected result:

Text metadata still displays and controls remain usable.

## TEST-DEPLOY-001 — Hosted app works

Steps:

1. Deploy static build.
2. Open hosted URL.
3. Search for card.
4. Add card.
5. Reload page.
6. Export backup.

Expected result:

Hosted version supports search, local persistence, and backup export.

## 6. Unit Test Requirements

Unit tests should cover pure logic that can break silently.

## 6.1 Normalization tests

Test cases:

1. Card names normalize consistently.
2. Case differences do not create separate grouped rows.
3. Extra whitespace is removed.

## 6.2 Unique key tests

Test cases:

1. Same cardId + same finishType returns same key.
2. Same cardId + different finishType returns different key.
3. Different cardId + same finishType returns different key.

## 6.3 Collection mutation tests

Test cases:

1. Add missing item creates quantity 1.
2. Add existing item increments quantity.
3. Remove existing item decrements quantity.
4. Remove quantity 1 deletes item.
5. Remove missing item does not create negative quantity.

## 6.4 Legality filter tests

Test cases:

1. Standard legal card passes Standard filter.
2. Non-Standard card fails Standard filter.
3. Expanded legal card passes Expanded filter.
4. All filter includes all cards.
5. Missing legality is handled safely.

## 6.5 Finish inference tests

Test cases:

1. Card with normal finish shows normal button.
2. Card with holofoil finish shows holofoil button.
3. Card with reverse holofoil finish shows reverse holofoil button.
4. Missing finish data does not crash.

## 6.6 Backup validation tests

Test cases:

1. Valid backup passes.
2. Invalid JSON fails.
3. Missing app identifier fails or warns.
4. Missing schemaVersion fails.
5. Unsupported schemaVersion fails.
6. Invalid item row is skipped or reported.

## 7. Integration Test Requirements

Integration tests should cover interactions between services.

## 7.1 Storage integration

Scenarios:

1. Save item to IndexedDB and read it back.
2. Add item through mutation service and verify storage.
3. Remove item through mutation service and verify storage.
4. Export reads all stored items.
5. Import writes items to storage.

## 7.2 UI integration

Scenarios:

1. Search result add button updates collection quantity.
2. Collection view reflects search page changes.
3. Backup warning reflects collection changes.
4. Import updates collection view.

## 8. Regression Test Checklist

Run before each release:

1. Search works.
2. Standard filter works.
3. Expanded filter works.
4. Add works.
5. Remove works.
6. Quantity cannot go below zero.
7. Collection persists after reload.
8. Grouped view works.
9. Exact-printing view works.
10. Export works.
11. Import merge works.
12. Import replace works.
13. Invalid import does not damage collection.
14. Backup warning appears.
15. Hosted app works.

## 9. Release Readiness Checklist

MVP may be released only when:

1. All MVP functional requirements are implemented.
2. Manual acceptance tests pass.
3. Backup/export works reliably.
4. Import validation prevents obvious data corruption.
5. No known bug causes collection loss.
6. No API key is exposed in frontend code.
7. Hosted static site loads successfully.
8. README explains local-first storage and backup responsibility.
9. README explains known limitations.

## 10. No-Go Conditions

Do not release MVP if:

1. Collection data does not persist after reload.
2. Export does not work.
3. Import can silently overwrite data.
4. Remove can create negative quantity.
5. Search requires exposing a secret API key.
6. The app sends local collection data to an external backend.
7. Existing collection becomes inaccessible when API search fails.

## 11. Post-MVP Validation Candidates

Only after MVP passes:

1. Evaluate whether card-name grouping is accurate enough.
2. Evaluate whether finish type inference is good enough.
3. Evaluate whether local-only storage is acceptable after real use.
4. Evaluate whether image view is useful or distracting.
5. Evaluate whether cloud sync is still worth the complexity.
6. Evaluate whether deck-building features are actually needed.

