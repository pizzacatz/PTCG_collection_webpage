# Technical Vocabulary — this project, three ways

The same story told three times: (1) in full industry jargon, (2) in plain
language with the matching technical term after each phrase, (3) as a
glossary table anchoring every term to the moment it appeared in this
project. Read 1 to test yourself, 2 to decode it, 3 to make it stick.

---

## 1. The jargon-dense version

### What it is

PokéPlayer Collection Manager is a **single-page application (SPA)** built
with **React 19** function components and **hooks** (`useState`, `useEffect`,
`useCallback`, `useRef` — all in `src/App.tsx`), written in **TypeScript**
against **type-only interfaces** (`import type { PokemonCard } from
'./models/card'`) so the compiler enforces the shape of cards, collection
rows, and backup files at build time. There is no backend: it's a
**local-first**, **static site** bundled by **Vite** (`vite.config.ts`) and
deployed to **GitHub Pages** via `gh-pages -d dist` under a non-root **base
path** (`base: '/PTCG_collection_webpage/'`).

### Data and state

The card catalog is fetched from a third-party **REST API**
(`api.pokemontcg.io/v2/cards`) using a hand-built **Lucene query string**
(`name:"*query*" legalities.standard:Legal`, `pokemonApi.ts`). Requests are
**debounced** — a 450ms `setTimeout` in a `useEffect` cleanup pattern delays
the API call until the user stops typing (`App.tsx`) — and **memoized** in an
in-**memory cache** keyed by query+format+supertype (`searchCache` **Map**,
`pokemonApi.ts`) so repeat searches in the same session skip the network
entirely. A `429` response is treated as a **rate-limit** condition and
surfaced as a user-facing error rather than retried silently.

Owned cards persist in **IndexedDB** (`collectionStorage.ts`), a browser-native
**asynchronous key-value object store**. The app opens a single **object
store** (`db.createObjectStore(STORE_NAME, { keyPath: 'id' })`) and reads/
writes through explicit **readonly**/**readwrite** **transactions**, resolving
promises from `onsuccess`/`oncomplete` callbacks — the classic **callback-to-
promise adapter** pattern needed because IndexedDB predates `async`/`await`.
Two small **counters** (changes-since-backup, last-backup-timestamp) live
separately in **`localStorage`**, a synchronous key-value store, since they're
simple scalars that don't need the object store's transactional guarantees.

### The hard parts

Every owned card variant is addressed by a **composite key** —
`cardId + '_' + finishType` (`getCollectionItemKey`, `models/collection.ts`) —
so the same physical printing can be tracked separately as normal, holofoil,
or reverse-holofoil. Because the upstream API doesn't always expose which
finishes exist, `finishTypes.ts` runs a **heuristic fallback**: it prefers the
API's own `finishes` array, and failing that, pattern-matches on `rarity`
substrings to guess.

Grouping "the same playable card" across many exact printings needs a second
derived key, `normalizedName` (`utils/normalize.ts`): a **Unicode
normalization** pass (`NFD` + stripping **combining diacritical marks**)
folds accented letters to ASCII, then gender-symbol and punctuation
substitutions and **regex**-based character stripping produce a stable
**grouping key** independent of card printing.

Format **legality** is the messiest domain logic (`utils/legality.ts`): the
API's own `legalities.standard`/`expanded` flags are necessary but not
sufficient, so the module layers **client-side overrides** on top — a
**regulation-mark allowlist** (`LEGAL_STANDARD_REG_MARKS`), a **reprint
exception list** for cards whose current legal status doesn't match their
printed mark, and a **hardcoded data patch** (`CARD_REGULATION_MARK_OVERRIDES`)
correcting specific card IDs the upstream API mis-tags. This is a **data
reconciliation** problem — trusting an external source of truth except where
it's known-wrong — and the comments in the file are explicit maintenance
instructions for future **rotations** of the mark allowlist.

### Backup, import, and the build

Because the *only* persistence is one browser's IndexedDB, export/import is
treated as core, not optional. Export serializes the collection plus a
**`schemaVersion`** into a JSON **`Blob`**, wires it to an **object URL**
(`URL.createObjectURL`), and triggers a synthetic `<a download>` click —
a *client-only* file download with no server round-trip. Import runs the
uploaded JSON through **schema validation** (`validateBackupSchema`,
`models/backup.ts`) that checks the app identifier, `schemaVersion`
**compatibility**, and required fields per row before offering two
**reconciliation strategies**: a **merge** (quantities summed by matching ID)
or a destructive **replace** (`overwriteCollection`, gated behind a
`window.confirm` guard). The whole app is linted with a **flat ESLint
config** (`eslint.config.js`) combining `typescript-eslint`,
`eslint-plugin-react-hooks`, and `eslint-plugin-react-refresh`, and built
with `tsc -b && vite build` — a **type-check-then-bundle** pipeline that
fails the build on type errors before Vite ever bundles anything.

---

## 2. The plain-language version

This project is a Pokémon-card-collection tracker that runs entirely as a
webpage — no login, no server database (**local-first**, **static site**).
It's written in React (a UI library that lets you describe the screen as
components), using **TypeScript** so misspelled field names or wrong data
shapes get caught before the app even runs (**type checking**). The whole
thing is packaged by a build tool called **Vite** and published to GitHub's
free static-page hosting (**GitHub Pages**), which is why the app lives under
a URL subfolder rather than a plain domain root (**base path**).

Searching for a card sends a request to a public Pokémon card database over
the internet (**REST API**), built as a special search-string format that
supports wildcards (**Lucene query**, e.g. "any card whose name contains
this text"). To avoid hammering that database on every keystroke, the app
waits until you stop typing for a beat before searching (**debouncing**), and
it also remembers the last few searches for the current tab session so
repeating one is instant and free (**in-memory caching**). If the database
says "slow down" (an HTTP 429 response — **rate limiting**), the app shows an
error instead of silently retrying forever.

Your actual collection — what you own — is saved inside the browser itself,
in a proper mini-database built into every browser called **IndexedDB**
(distinct from the simpler `localStorage`, which the app uses only for two
small numbers: how many changes you've made since your last backup, and when
that backup was). Reading and writing that mini-database happens through an
older-style callback API that the code wraps in modern promises so the rest
of the app can just `await` it.

Every "copy of a card you own" is tracked by *which finish* it is (normal,
holo, or reverse-holo), so the app builds one combined ID out of the card's
ID and its finish (**composite key**). Since the source database doesn't
always say which finishes exist for older cards, the app guesses from the
card's stated rarity when it has to (**fallback heuristic**).

Grouping "Pikachu" from every different set into one row also takes work:
names get stripped of accents, gender symbols, and inconsistent punctuation
into one clean lowercase form used purely for grouping (**name
normalization**), while every exact printing is still kept underneath.

The trickiest logic decides whether a card can legally be played in the
Standard format. The public database's own legal/banned flag isn't always
right (it's sometimes out of date), so the app keeps its own manually
maintained lists on top: which regulation-mark letters currently count as
Standard-legal, a small list of card names that stay legal via reprints even
though their original printing is outdated, and a couple of specific card IDs
the app knows the public database mis-labeled (**hardcoded corrections /
data patch**). Those lists are written as things a future maintainer edits by
hand each time the tournament format rotates.

Because your whole collection lives in one browser and could be wiped by
clearing site data, exporting and importing a backup file is treated as a
core feature, not an extra. Exporting builds a JSON file entirely inside the
browser (no server involved) and triggers a normal file download. Importing
checks that the uploaded file is actually a compatible backup (right app
name, right version number, right fields) before letting you either combine
it with what you already have (**merge**, adding quantities together) or wipe
your current collection and replace it outright (**replace**, guarded by an
extra confirmation popup since it's destructive). Finally, the code is
checked automatically for style and common mistakes (**linting**) and the
build refuses to package the app if the TypeScript type-checker finds an
error first (**build-time type checking**).

---

## 3. Glossary — term → meaning → where it happened here

### Frontend & build tooling

| Term | Plain meaning | In this project |
|---|---|---|
| **single-page application (SPA)** | one HTML page whose content is swapped by JS, no full reloads | the whole app; `activeTab` state switches between Search/Collection/Settings in `App.tsx` |
| **React / function component** | UI library; a component is a function returning markup | `App()` in `src/App.tsx` is the entire UI |
| **hooks** (`useState`, `useEffect`, `useCallback`, `useRef`) | built-in functions for state/side-effects in function components | collection state, the search-debounce effect, `ownedQuantitiesMap`, `fileInputRef` |
| **TypeScript** | JS with static types checked before running | every file in `src/`; `.ts`/`.tsx` extensions |
| **type-only import** | import that only exists for type-checking, erased at build time | `import type { PokemonCard } from '../models/card'` throughout |
| **interface** | a named shape a value must match | `PokemonCard`, `CollectionItem`, `BackupData` |
| **controlled input** | an `<input>` whose value is driven by React state | `searchQuery`/`onChange={(e) => setSearchQuery(...)}` in `App.tsx` |
| **conditional rendering** | showing different JSX based on state | `{activeTab === 'search' && (...)}` blocks in `App.tsx` |
| **Vite** | dev server + bundler | `vite.config.ts`, `npm run dev`/`build` |
| **base path** | URL subfolder a static site is served from | `base: '/PTCG_collection_webpage/'` in `vite.config.ts` |
| **static site / static hosting** | plain files served with no backend server | `dist/` deployed via `gh-pages -d dist` |
| **flat ESLint config** | modern array-based ESLint config format | `eslint.config.js` |
| **build-time type checking** | compiler rejects the build on type errors | `"build": "tsc -b && vite build"` in `package.json` |

### Networking & caching

| Term | Plain meaning | In this project |
|---|---|---|
| **REST API** | fetch data over HTTP from a remote service | `https://api.pokemontcg.io/v2/cards` in `pokemonApi.ts` |
| **Lucene query string** | text search syntax with field:value and wildcards | `name:"*${query}*" legalities.standard:Legal` in `searchCards` |
| **debounce** | delay an action until input pauses | 450ms `setTimeout` in the search `useEffect`, `App.tsx` |
| **in-memory cache / memoization** | remember a result to skip repeat work | `searchCache` `Map` in `pokemonApi.ts`, cleared by `clearCache()` |
| **rate limiting** | server rejects requests past a quota | HTTP 429 branch in `searchCards`, surfaced as a friendly error |
| **API key** | secret token to raise your request quota | optional key stored via `getApiKey`/`setApiKey`, `pokemonApi.ts` |

### Data & persistence

| Term | Plain meaning | In this project |
|---|---|---|
| **IndexedDB** | browser-native async key-value database | `collectionStorage.ts`, `DB_NAME = 'PTCG_Collection_DB'` |
| **object store** | a "table" inside an IndexedDB database | `db.createObjectStore(STORE_NAME, { keyPath: 'id' })` |
| **transaction** (readonly/readwrite) | a scoped, atomic group of DB operations | `db.transaction(STORE_NAME, 'readwrite')` in `saveItem`/`deleteItem` |
| **callback-to-promise adapter** | wrapping an old callback API in a `Promise` | every method in `collectionStorage.ts` wraps `onsuccess`/`onerror` in `new Promise(...)` |
| **`localStorage`** | simple synchronous browser key-value storage | `ptcg_changes_since_backup`, `ptcg_last_backup_at`, `ptcg_api_key` |
| **composite key** | a unique ID built from multiple fields | `getCollectionItemKey(cardId, finishType)` → `"sv1-123_holofoil"` |
| **schema versioning** | a version number so old/new data formats can be told apart | `BACKUP_SCHEMA_VERSION`, checked in `validateBackupSchema` |
| **schema validation** | checking that data matches an expected shape before trusting it | `validateBackupSchema` in `models/backup.ts` |

### Domain logic (cards, legality, grouping)

| Term | Plain meaning | In this project |
|---|---|---|
| **fallback heuristic** | a guess used only when the real answer is unavailable | `inferAvailableFinishes` falling back to rarity-string matching in `finishTypes.ts` |
| **Unicode normalization (NFD)** | decomposing accented characters into base + accent marks | `name.normalize('NFD')` in `normalizeCardName`, `utils/normalize.ts` |
| **combining diacritical marks** | the accent-mark characters stripped after NFD | `.replace(/[̀-ͯ]/g, '')` |
| **grouping key** | a derived value used to bucket records together | `normalizedName` used to group printings under one playable card |
| **allowlist** | an explicit list of values treated as valid | `LEGAL_STANDARD_REG_MARKS` (`'H','I','J'`) in `legality.ts` |
| **exception list** | explicit overrides layered on top of a general rule | `LEGAL_REPRINT_EXCEPTIONS`, `ROTATED_TRAINER_NAMES` in `legality.ts` |
| **hardcoded data patch / override map** | manual corrections for known-wrong upstream data | `CARD_REGULATION_MARK_OVERRIDES` (`sv5-140`, `sv5-149`) in `legality.ts` |
| **data reconciliation** | resolving conflicts between an external source and local corrections | all of `isCardFormatLegal`'s override logic |
| **format rotation** | periodic change in which sets/marks are tournament-legal | the maintenance comments above `LEGAL_STANDARD_REG_MARKS` |

### Backup & import/export

| Term | Plain meaning | In this project |
|---|---|---|
| **`Blob`** | an in-memory binary/text file-like object | `new Blob([jsonString], { type: 'application/json' })` in `backupService.ts` |
| **object URL** | a temporary browser URL pointing at a `Blob` | `URL.createObjectURL(blob)` / `URL.revokeObjectURL(url)` |
| **client-only file download** | triggering a save-to-disk with no server involved | synthetic `<a download>` click in `exportBackup` |
| **merge** (reconciliation strategy) | combine imported and existing data, summing quantities | `backupService.mergeImport` |
| **replace** (reconciliation strategy) | discard existing data, use only the imported set | `backupService.replaceImport`, gated by `window.confirm` |
| **compatibility check** | validating a file matches the expected app/version before use | `data.app !== BACKUP_APP_ID` / `schemaVersion` checks in `validateBackupSchema` |
