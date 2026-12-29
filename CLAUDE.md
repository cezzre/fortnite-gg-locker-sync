# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Two independent single-file browser userscripts. There is no build step, `package.json`, dependency or linter: each `.user.js` is both the source and the shipped artifact.

- `fortnite-locker-sync.user.js` syncs an Epic Games account's Fortnite cosmetics and Sprites into the user's own Fortnite.GG collection pages.
- `fortnite-stats.user.js` adds a read-only Statistics view to the Fortnite.GG menu. It is separate so that the sync script stays small and asks for fewer sites. Never make one depend on the other: either may be installed alone, or both on the same page.

**Pushing to `main` is a release.** `@updateURL`/`@downloadURL` point at the raw files on `main`, so installed copies update from there once `@version` increases.

## Commands

```sh
node --check fortnite-locker-sync.user.js   # syntax
node --check fortnite-stats.user.js
node tests/userscript.test.cjs              # locker script, ~1s, no network
node tests/stats.test.cjs                   # statistics script, same
```

There is no test filter; each suite is one sequential script of `check(name, fn)` groups that stops at the first failure.

After any change to a userscript header, regenerate its metadata file (the tests require an exact match):

```sh
sed '/^\/\/ ==\/UserScript==$/q' fortnite-locker-sync.user.js > fortnite-locker-sync.meta.js
sed '/^\/\/ ==\/UserScript==$/q' fortnite-stats.user.js > fortnite-stats.meta.js
```

## Release checklist

0. The scripts have separate versions. Bump only the one that changed, and leave the other file untouched.
1. Bump `@version` in the userscript and regenerate its `.meta.js` file.
2. Add a `CHANGELOG.md` section.
3. Update the version badge in `README.md`, and its check-group count under "Development". No test covers these.
4. Commit messages follow `Release vX.Y.Z: summary`, or `Release statistics vX.Y.Z: summary`.

## Pre-releases

The `beta` branch serves test versions from its own raw link. For both scripts it differs from `main` only in `@updateURL`/`@downloadURL` (and the tests that check them), so beta installs keep updating from `beta`.

- Merge the development branch into `beta`, keep the `/beta/` URLs, regenerate the meta file and run the tests.
- Number test versions with a fourth part (`1.15.0.1`), so the next release is always higher. Test versions of the statistics script are `0.9.x` until its first release, 1.0.0.
- The locker script on `beta` is 1.15.0.13: 1.15.0 plus the wishlist removal, developed on its own branch from `main`.
- Release to `main` from the development branch, then bring `beta` to the same version. Never merge `beta` into `main`: its URLs would move every user to test versions.

## Architecture

### Locker script

Everything lives in one IIFE. `@match` covers all of Fortnite.GG only so managers list the script on every page. The IIFE returns early unless the page is a top-level `/locker` or `/sprites` collection page (no `custom-sort` or `import` parameter). `isSprites` then selects one of two flows, both started by `launcher.onclick`, which owns the abort controller, the per-collection Web Lock, error display and cleanup.

**Locker flow (`once`)**: `login` (Epic device code) → `collect` (`athena` and `common_core` profiles, mapped to Fortnite.GG IDs through `/api/items.json`, plus built-in emotes from Fortnite-API and complete bundles from `/api/bundles.json`) → `fresh` → `descriptions` (names from Fortnite-API) → `preview` → `fresh` again → `importLink` → hidden iframe → `confirmImport` → `clearWishlist`.
- `readWishlist` reads the `WishlistItems` array from the locker page. It is optional: unreadable means the wishlist is left alone. `clearWishlist` sends the site's own `POST /wishlist` with `delete=<id>`, one item each, only for items marked in the preview and confirmed in the locker. `tidy` rows are wishes whose item is already in the locker: they share the additions view but must never enter the import payload, and start unselected if Epic lacks the item. With only those selected, no import is submitted. Its failure must not make the import look failed.
- The import payload is the *whole* merged locker, not just the additions: the Athena creation date plus delta-encoded sorted IDs, raw-DEFLATEd by the local `deflateLocker` and base64url-encoded.
- Bundles are inferred, not reported by Epic: a detail with `parts` is a bundle, always unselected and in its own group. Both extra lists are optional; if one fails, `partial` adds a note.
- `unownedItems` lists locker items Epic lacks: only named entries of the main Fortnite-API list, matched by exact ID, never bundles. `once` alternates two `preview` views (null means switch); `remaining` builds the payload without the selected items. This relies on the site's import replacing the locker rather than merging (a live removal worked 2026-12-27); `confirmImport` fails if removed items are still there.
- `fresh` parses fetched HTML and falls back to scrolling a hidden iframe (`renderedLocker`).
  The site emits `LockerItems=ThisItems` with the literal array in `ThisItems`, and leaves `#js-locker-count` blank in fetched HTML (seen live 2026-12-26). `locker()` then accepts the list only if it contains every server-rendered card; a blank counter never counts as an empty locker.

**Sprite flow (`onceSprites`)**: `login` with an EG1 token → `collectSprites` (public FN Api catalog, EOS token exchange, Magpie inventory) → `freshSprites` → `spritePlan` → `preview` → preflight → one POST per changed field, with a re-read before each → `confirmSprites`.
- `spriteCatalog` joins backend IDs to page cards on a `parent:variant` key, with style aliases. `Jeweled` (Fortune) and `LiquidGold` (Gold) are different variants.
- Fortnite.GG encodes mastery as level 5 and not owned as -1. An unmastered Epic level 5 is therefore written as 4.
- Stamps are a bitmask: 1 First Edition, 2 Victory Royale.

**Transports**: `request` uses the GM API for cross-origin JSON; `fetchData` uses `fetch` for Fortnite.GG. Both enforce their own deadline because some userscript managers ignore `timeout`. `reach` repeats a `request` that could not connect, because Safari fails the first request to a host while it asks for permission. Use it only for requests that change nothing; sign-in polling has its own loop, and `endSession` stays single.

### Statistics script

`fortnite-stats.user.js` is one IIFE too. On every top-level page it adds the menu entry, and it attaches the dialog on first use. `launch` owns the abort controller, error display and cleanup.

**Statistics flow (`onceStats`)**: `login` with an EG1 token → `collectStats` (`athena` attributes, Statsproxy counters, ranks, `collectLocker`, `collectTeam` and `collectExtras`) → `endSession` → public names and Fortnite.GG IDs → `showStats`. Read-only, no Web Lock. `placeEntry` adds a link right before Notifications in both site menus (`nav.header-menu` on wide screens, `nav#menu` on phones; markup seen live 2026-12-28), else before the Locker or Shop link. Links are matched by address because the site translates their text. The locker page gets a button only if no menu is found.
- Counters look like `br_<metric>_<input>_m0_playlist_<name>`; `placetop1` is wins. Epic has no match history. K/D is computed as kills / (matches - wins).
- **A season is a page, and everything on it belongs to that season.** What Epic only counts in total (crowned wins, use counters, shared play) appears on the all-time page alone. The level bars are the season selector.
- A signed-in owner can read the counters while private. Season figures are the difference between two totals counted from the first season (`windowRows`), and they are often wrong: on a live account (2026-12-28) some seasons matched the profile's wins, some matched only when asked for directly, and some never did. `collectStats` therefore compares each season's wins with the profile and picks the closer of the two methods. It marks a small difference as approximate (`rough`) and drops the figures (`rows = null`) otherwise. The current season lags behind the profile, so it gets more tolerance. All figures are dropped if every past total equals today's, because Epic then ignored the dates.
- `seasonStarts` uses the exact start times in Epic's list of ranked tracks, else `seasonDays` at 08:00 UTC. Midnight gives much worse figures.
- `collectLocker` reads the equipped outfit and the usage counters from the locker service with an EOS token (works live). What one use means is unknown, and no last use was older than a year, so the counters may not go back to the beginning. The public lists are downloaded whole, because asking for single items would reveal what the account uses.
- `obtainedItems` and `questsDone` rely on dates that Epic also sets when it moves items in bulk, so `withoutBulkDays` drops days with a large share of everything. Old quests are deleted: show them for the current season only.
- `collectTeam` is optional and asks Epic for the names of the shown teammates only. What one interaction means is unknown.
- Ranked progress comes from the Habanero service and is optional: `rankedModes` keeps the latest rank and the best across seasons, and `seasonRanks` assigns each entry to the season of its last match. Divisions 0-14 are Bronze to Diamond in threes, then Elite, Champion and Unreal.
- `seasonHistory` merges a past pass into its season only when `passSeason` can read the season number (`AthenaSeason:athenaseason<N>`). Other passes are not shown.
- `s<N>_social_bp_level` is assumed to be the pass level in hundredths; it has not been checked against the game.
- The `common_core` profile also holds purchases, receipts and gift recipients. Never show them.

**Code present in both scripts.** Sign-in, `request`, `reach`, `fetchData`, `endSession` and a few helpers are copied, because there is no build step. Change them in both files: `tests/stats.test.cjs` fails if they drift apart.

## Invariants

These protect users' collections and credentials. Do not relax them for convenience.

- Nothing is written before the preview is confirmed by a trusted click (`isTrusted`).
- Re-read the destination immediately before writing. Submit each write once and never retry it, even after a timeout; only confirmation reads may be retried.
- Set `committed=true` before the first write. It disables cancelling and changes how errors are reported.
- Fail closed: partial, duplicate or ambiguous data throws. Never remove Sprites the source lacks. Remove locker items only when the user selects them in the unowned view: never preselect them, and keep removal off while any Epic ID is unmatched. Never mix additions and removals in one write. Never preselect a Sprite change that loses a level, mastery or stamp, and never send a stamp value Epic did not clearly supply.
- Epic tokens go only to Epic hosts and stay in memory. Requests to Fortnite-API and FN Api carry no credentials or account data.
- After every `await`, call `assertRunning(signal)` before continuing.
- `endSession` revokes the Epic token right after `collect`/`collectSprites`, on success, failure or cancel. It is sent once, never awaited, and must not use the run's abort signal. The derived EOS token has no known revoke endpoint and just expires.
- The two embedded OAuth client credentials (`switchToken`, `eosClient`) are intentional static client IDs, not leaked user secrets.
- Keep the MIT notice in the userscript; the tests compare it with `LICENSE`.

## Conventions

- Keep the source readable, because Greasy Fork rejects minified code: Prettier style (`--single-quote --quote-props preserve --print-width 110`), a blank line between top-level functions, and comments that explain *why*.
- Any new cross-origin host needs an `@connect` line, a regenerated meta file and a row in the README privacy table.
- User-visible text is translated into all 13 languages and never fetched remotely:
  - `tr('English','Italiano')` for general text. Pass both as single-quoted literals, since the tests find them by regex, and add the English string as a key in the 11 other `translations` blocks. Preserve leading and trailing spaces; strings are concatenated.
  - `st('key')` for Sprite text and `sp(index)` for preview labels. Both are **positional arrays**: append at the end, in every language.
- Each Sprite validation failure has its own `spriteError('Sxx')` code. Give new checks a new code.
- **Locker and Sprite dialogs must keep the same look.** They share one `style`, the `group()`/`card()` helpers in `preview`, and Fortnite.GG's `global.css` and `sprites.css`, linked in the shadow root. Reuse the site's class names and add only layout; apply any visual change to both. Check new class names against those files (`.arrow`, for example, is already taken).
- Build DOM with `el()` and `textContent`, never `innerHTML`. The dialog lives in a closed shadow root.

## Hardcoded values that go stale

- `spriteModules`: one ID per season. A module missing here is never requested.
- `seasonDays` (statistics script): the first day of each season, used when Epic's ranked list lacks it.
- XP thresholds in `spriteLevel`, and the style aliases in `spriteCatalog`.
- Fortnite.GG selectors (`#change-privacy`, `#js-locker-count`, `.sprite-card` and its data attributes).

## Tests

Each suite's `harness()` runs the real userscript in a `vm` context with a minimal fake DOM and manual timers. It injects an `exports` string before the closing `})();`, so:

- The script must still end with `})();`.
- To test a new function, add it to `globalThis.test` in `exports`; to stub one, add a `case` to `replace`. Stubbing works by reassigning function declarations, so do not turn those into `const`.
- `h.start()` sets the active state and returns the controller; `h.fireNext()` advances to the next timer.

Use synthetic accounts only. The suite cannot verify layout, focus, real userscript managers or the live sites; say so when a change touches those, and never run a live import to check something without the user's explicit approval.
