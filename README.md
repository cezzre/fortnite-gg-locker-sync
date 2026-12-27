<h1 align="center">🎒 Fortnite.GG Locker & Sprites Sync</h1>

<p align="center">
  <strong>Your cosmetics and Sprites. Preview every change.</strong><br>
  A browser userscript for syncing Epic Games collections with your own Fortnite.GG pages.
</p>

<p align="center">
  <code>v1.12.3</code> &nbsp;·&nbsp; 13 languages &nbsp;·&nbsp; <a href="LICENSE">MIT license</a>
</p>

<p align="center">
  <a href="https://github.com/cezzre/fortnite-gg-locker-sync/actions/workflows/tests.yml"><img src="https://github.com/cezzre/fortnite-gg-locker-sync/actions/workflows/tests.yml/badge.svg?branch=main" alt="Tests"></a>
</p>

<p align="center">
  <a href="fortnite-locker-sync.user.js"><strong>Open the userscript →</strong></a>
  &nbsp;&nbsp; <a href="CHANGELOG.md">Release notes</a>
</p>

<p align="center">
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="#use">Use</a> &nbsp;·&nbsp;
  <a href="#privacy">Privacy</a> &nbsp;·&nbsp;
  <a href="#questions">Questions</a> &nbsp;·&nbsp;
  <a href="#development">Development</a>
</p>

---

## Features

| | |
| :--- | :--- |
| **Preview before importing** | See new items as cards grouped by category before confirming. |
| **Choose individual additions** | Import your selection while preserving existing locker items. |
| **Sprite sync** | Preview levels, permanent mastery, and stamps across four season modules. |
| **Preserve unknown stamps** | Missing or unsupported Epic stamp values never overwrite Fortnite.GG stamps. |
| **Automatic account setup** | Detects your own locker and reads the Epic profile date at runtime. No IDs or dates to edit. |
| **Collections of different sizes** | Supports small collections, verified empty lockers, and larger first imports. |
| **Native look** | Both previews reuse Fortnite.GG's own fonts, cards, and buttons in a responsive layout. |
| **13 languages** | Automatic language detection, regional variants, and right-to-left layout for Arabic. |

<details>
<summary><strong>Supported languages</strong></summary>

English · العربية · Deutsch · Español · Español (Latinoamérica) · Français · Italiano · 日本語 · 한국어 · Polski · Português (Brasil) · Русский · Türkçe

The interface uses the Fortnite.GG page language, then the browser language, with English as the fallback. Translations cover controls, status messages, and errors. Public cosmetic metadata requests use the detected language too.

All UI translations are bundled in the userscript; no translation files are downloaded.

</details>

## Install

1. **Get a userscript manager.** Use [Userscripts for Safari](https://github.com/quoid/userscripts), [Violentmonkey](https://violentmonkey.github.io/), or another manager providing `GM.xmlHttpRequest` or `GM_xmlhttpRequest`, plus `GM.openInTab`.
2. **Install the script.** Open the [raw userscript](https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/main/fortnite-locker-sync.user.js) and accept the installation in your manager. In Userscripts, open the Safari extension popup to access its installation prompt. You can also paste the complete file into a new userscript.
3. **Open your collection.** Sign in to Fortnite.GG and open your own [locker](https://fortnite.gg/locker) or [Sprites collection](https://fortnite.gg/sprites).

> **Updating from v1.9.0 or earlier?** Reinstall once from the raw link: those versions disabled remote updates. Starting with v1.9.1, the script provides GitHub update and download URLs.

**Violentmonkey:** enable its script-update checks and automatic updates in the extension settings. **Userscripts:** the extension periodically checks for updates and shows them in its popup; applying an available update can require confirmation, depending on the installed version. See the [Userscripts update documentation](https://github.com/quoid/userscripts#metadata).

## Use

1. Click **Import** / **Importa** in your locker.
2. Sign in on the Epic Games tab, which is requested in the foreground.
3. Check the **Epic account** and **destination locker** shown in the preview.
4. Choose the items to add, then confirm **Import**. Items without a resolved name start unchecked.
5. Wait for confirmation, then click **Reload** / **Ricarica** to see your updated locker.

**Cancel** stops pending requests and waits before submission. Once submission starts, cancellation is disabled while the result is checked. If confirmation fails, reload your locker before trying again.

### Sprites

Open your own **Sprites collection** and click **Import**. The script signs in directly with Epic, reads the supported season modules, and shows only proposed changes. Select the variants you want, check the Epic account and destination, then confirm **Import**. Opening the preview or cancelling it does not save anything.

| In the preview | What it means |
| :--- | :--- |
| **New** | Sprites that will be added to your collection. Selected by default. |
| **Improved** | Sprites that gain a level, permanent mastery, or a stamp. Selected by default. |
| **Going down** | Sprites that would lose a level, mastery, or a stamp because Epic reports less than Fortnite.GG. **Not selected** unless you choose them. |
| **Old value → new value** | The destination change you are approving. Fortnite.GG represents mastery as level 5. |

Hover over a row for the exact Epic level, XP, and before/after values. Both previews use Fortnite.GG's own stylesheets.

**Mastery and levels:** a permanently mastered Sprite is imported as level 5 to preserve its Mastered status on Fortnite.GG, while its actual Epic level remains available when hovering over its row. For a level-5 Sprite that has not earned permanent mastery, the destination is capped at level 4 and explained in the preview. Fortnite.GG cannot independently represent both current level and permanent mastery.

**Stamps:** First Edition is bit 1, Victory Royale is bit 2, and both are bit 3. Known values can add or remove stamps, with the before/after shown in the preview. Missing, malformed, or unsupported values are omitted from writes entirely, preserving existing stamps. An absent Sprite is never removed from the collection.

The supported inventory modules are **C7 S3, C7 S4, C7 Mini Season, and Infinite S1 (C8 S1)**. Returning Sprites may still live in an older module, so all four are read. Only mapped, positive inventory entitlements with valid XP and mastery are eligible. Unreleased variants are not modified. The bundled current XP thresholds are 0, 400, 1,000, 2,200, and 4,000; changes to Epic's curve or season modules require a script update.

Before saving, every selected change is checked against a new collection snapshot. Each changed field is rechecked immediately before its native POST. Concurrent changes to a field being written stop the operation and require a new preview; unrelated fields are left alone. There is no atomic multi-Sprite transaction: an interruption can leave a partial import. POSTs are never automatically repeated, including after a timeout; reload and inspect the collection before retrying. Confirmation retries only read the collection.

The Sprite launcher is on the collection page, not individual Sprite detail pages. The site's existing manual controls remain available.

<details>
<summary><strong>What happens during an import?</strong></summary>

The script reads the Epic `athena` and `common_core` profiles once each, validates them, and maps the cosmetics to Fortnite.GG IDs. It then reads your current locker and shows the new items in the preview.

After you approve, it reads the locker again and merges your selected additions into that latest snapshot. One import is submitted through a hidden iframe. The result is checked with up to three read attempts; a temporary confirmation error never causes the import to be resubmitted.

When a complete locker cannot be read from its HTML, a hidden rendered copy is used as a fallback.

</details>

<details>
<summary><strong>Validation and limits</strong></summary>

- The Fortnite.GG page must contain its ownership control. Invalid or ambiguous destination links are rejected.
- Both Epic responses must contain full profiles with the expected profile IDs and the signed-in account ID. The Athena creation date must be valid.
- Cosmetic IDs, duplicates, and locker counts are checked. Empty lockers require an explicit empty `LockerItems` snapshot, so a page still loading is rejected.
- If known cosmetic categories are present but nothing can be mapped, the operation stops.
- The catalog must contain at least **20,000 valid entries**. The encoded import payload must fit within **31,000 characters**; select fewer items if it is too large.
- A trusted confirmation click is required. Session-expiry checks include a **30-second safety margin**.
- A per-locker cross-tab lock is used where the browser supports Web Locks.
- Request deadlines are enforced independently of the userscript manager, including while reading fetch response bodies.

The configuration contains general limits and timeouts. Account details and collection sizes are determined at runtime.

</details>

## Privacy

Your Epic password is entered on Epic's website. The script keeps the account access token in memory for the operation and does not write it to browser storage.

| Service | Purpose | Credentials |
| :--- | :--- | :--- |
| **Epic Games** | Sign-in and the two Fortnite profiles | Epic authorization is sent to Epic Games. |
| **Epic EOS / Magpie** | Sprite authentication and private inventory | Epic credentials are sent only to Epic endpoints; tokens stay in memory. |
| **Fortnite.GG** | Cosmetic ID catalog, collection reads, and imports | Collection operations use your Fortnite.GG session; catalog requests omit cookies. |
| **Fortnite-API** | Optional cosmetic names and categories | Requests omit cookies and Epic authorization. |
| **FN Api** (`prod.fn-api.cc`) | Public Sprite catalog and backend identifiers | Anonymous GET only; no Epic token, account ID, or private inventory is sent. |

The import URL contains your profile creation date and compressed cosmetic IDs. It does not contain the Epic account access token. Compression uses the local custom raw-DEFLATE implementation, with no compression library downloaded.

<details>
<summary><strong>About the OAuth client credential in the source</strong></summary>

The script retains the static OAuth client credential used by the upstream adaptation. It is separate from the account access token obtained when you sign in. Your account ID, display name, and profile creation date are read at runtime.

</details>

## Questions

<details>
<summary><strong>Why does it check my locker three times?</strong></summary>

There are three read stages: **before preview → immediately before import → confirmation afterward**. Confirmation may need additional read attempts.

The middle read accounts for changes made while you choose items. It reduces the chance of overwriting other edits, but cannot provide an atomic transaction with edits made after that read.

</details>

<details>
<summary><strong>Can I use a different Epic account?</strong></summary>

Fortnite.GG and Epic are separate sign-ins. Choose the Epic account you intend to import, then verify the account and destination shown in the preview before confirming.

</details>

<details>
<summary><strong>What if the import cannot be confirmed?</strong></summary>

Reload your Fortnite.GG locker and check its contents before starting another import. The script submits once and only retries the confirmation reads.

</details>

## Development

Run the local checks with Node.js. The test suite uses built-in modules, fake transports, a minimal DOM harness, and synthetic account details. No package installation is required.

```sh
node --check fortnite-locker-sync.user.js
node tests/userscript.test.cjs
```

**Local validation:** 45 check groups passed, including update-metadata consistency, modern and legacy GM transports, translation coverage for all 13 languages, and 254 compression round trips. Coverage includes the existing locker protections plus Sprite ownership, catalog ambiguity, Gold/Fortune mapping, XP boundaries, permanent mastery after XP resets, unknown stamp preservation, credential separation, all four inventory modules, concurrent edits, selected-only writes, separate native field requests, partial failures, expiry, and read-only confirmation retries.

For a release, increment `@version` and copy the complete userscript header into [fortnite-locker-sync.meta.js](fortnite-locker-sync.meta.js). Publish both files to `main`; the tests reject mismatched metadata. Update checks follow the userscript manager's schedule and settings.

The suite uses Node.js built-in modules. It does not sign in or perform a live import; actual browser focus, layout, and userscript-manager behavior require browser testing. No live collection was modified to validate Sprite synchronization.

---

## Credits

Adapted from [ItsReepze/fngg-locker-importer v4.1.1](https://github.com/ItsReepze/fngg-locker-importer), following its approach to runtime locker detection and the Epic profile creation date.

Cosmetic metadata comes from [Fortnite-API](https://fortnite-api.com/). The Epic Games logo path is attributed to [Simple Icons](https://simpleicons.org/) in the source.

Public Sprite definitions come from [FN Api](https://fn-api.cc/docs). Epic service formats are documented by the community in [FortniteEndpointsDocumentation](https://github.com/LeleDerGrasshalmi/FortniteEndpointsDocumentation), including the [current Sprite module update](https://github.com/LeleDerGrasshalmi/FortniteEndpointsDocumentation/pull/562). Private inventory is read directly from Epic.

Released under the [MIT license](LICENSE). The original copyright and license notice are retained in the userscript and license file.
