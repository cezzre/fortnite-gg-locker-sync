# Changelog

## 1.16.0 (in testing)

- Remove items from your Fortnite.GG wishlist once they have been added to your locker. A star marks them in the preview, struck through while the item is selected. Nothing else on your wishlist changes.
- Also list wishlist items that are already in your locker, in their own group, and remove the ones you select. This works even when there is nothing new to import. Items that are not on your Epic account start unselected.
- If the wishlist cannot be read, the import goes on without changing it and says so.

## Statistics 1.0.0 (in testing)

- New, separate script: **Statistics** in the Fortnite.GG menu, on every page. The locker script does not change and does not need it. It shows your own wins, K/D, eliminations, time played, modes and ranks, with one page per season and one for all time. The current season adds the items you used and what you played recently, and with whom; all time adds your best seasons, most used items and most frequent teammates. It also works when your statistics are private, and nothing is stored.
- Compare Epic's figures for each season with the wins in your profile, and leave out the ones that don't match.

## 1.15.0

- Continue on its own after you allow access to a site. Safari can ask for permission the first time each site is contacted, which used to stop the import. The script now says which site it is waiting for and keeps trying for up to two minutes, or 30 seconds for the optional item list.

## 1.14.0

- Show locker items that are on Fortnite.GG but not on your Epic account, and remove the ones you select. They start unselected, and nothing is removed until you confirm.
- Leave bundles, cars, Jam Tracks, instruments, banners and LEGO items out of that list, because their absence does not prove that you don't own them.
- Turn removal off when Epic reports items that Fortnite.GG does not recognize, and hide the list when the public item lists are unavailable.

## 1.13.1

- Show the script in your userscript manager on every Fortnite.GG page. The Import button still appears only on your locker and Sprites pages, and the script does nothing elsewhere.

## 1.13.0

- Import emotes that are built into an outfit or other cosmetic you own. Epic does not always list them separately.
- Suggest bundles whose items you all own, in a separate "Bundles you may own" group. They start unselected, because owning every item does not prove that you bought the bundle. Bundles with an unrecognized item are left out.
- Sign out of Epic Games on Epic's side as soon as your data has been read, even if you cancel or the import fails. Previously the token was only forgotten and stayed valid until it expired.
- Continue without these suggestions, and say so, if their public lists are unavailable.

## 1.12.3

- Review every translation. Sprites, the locker, mastery and Victory Royale now use the names Epic uses in game in each language, such as "spiritelli" in Italian and "Geister" in German.
- Translate the stamp names and the userscript description, which were still in English in most languages.
- Replace literal or technical wording, such as "reading" the locker and "iframe", with plain text.

## 1.12.2

- Rename the userscript to "Fortnite.GG • Locker & Sprites Sync" and localize its name in all 13 supported languages. If your userscript manager shows two copies after updating, remove the old one.

## 1.12.1

- Fix Sprite imports stopping with error S06 when the Sprites page is in list view with a season or other filter active. Fortnite.GG removes filtered Sprites from the page in that view, so the first comparison now uses a freshly downloaded copy, like every later one.

## 1.12.0

- Redesign the locker preview to match the Sprite preview, using Fortnite.GG's own stylesheets. New items appear as cards grouped by type, each group with its own select button.
- Collect items without a name in a separate "ID only" group at the end, still unselected by default.
- Use one shared style for both import dialogs.

## 1.11.0

- Redesign the Sprite preview with Fortnite.GG's own stylesheets, artwork, stamps and buttons. Changes are grouped as New, Improved and Going down, each with a plain description and its own select button. Exact Epic level, XP and before/after values appear when hovering over a row.
- Leave Sprites that would lose a level, mastery or a stamp unselected. Previously every change started selected.
- Show a progress bar while saving.
- Finish an import already being saved even if the Epic session expires, instead of stopping halfway.
- Count recognized Sprites with incomplete Epic data separately from unmatched IDs, and report a collection change found before saving without the "not confirmed" warning.

## 1.10.4

- Restore fast locker reads after a Fortnite.GG page change. When the page's item counter is blank, accept the embedded list only if it contains every item card in the downloaded page; otherwise use the rendered copy as before.
- Load banner names from the correct Fortnite-API endpoint and show Epic's internal banner name, since most public names are identical. Named banners now start selected in the preview.
- Keep waiting for Epic sign-in after temporary network or server errors, until the sign-in code expires. Rejected sign-ins still stop immediately.
- Count a Sprite as updated once any of its fields is saved, so partial failures no longer report zero.

## 1.10.3

- Replace Sprite preview shorthand with localized Before/After comparison tables and explicit ownership and permanent mastery states.
- Highlight changed fields and keep current Epic progress in a separate context line.

## 1.10.2

- Show only changed fields on Sprite preview cards so stamp-only differences are distinguishable from level or mastery corrections. Identical variants remain excluded.
- Add regression coverage for unchanged variants, incorrect mastery, missing variants, and stamp-only differences.

## 1.10.1

- Accept validated numeric-string EOS token lifetimes as well as numbers, retaining expiry safeguards.
- Include a distinct diagnostic code for each Sprite validation failure without exposing account data or tokens.

## 1.10.0

- Add Sprite synchronization on the installer's own Fortnite.GG Sprites collection page, with selectable previews and trusted confirmation before any write.
- Read Epic Magpie inventory through EG1 / EOS Connect for C7 S3, C7 S4, C7 Mini Season, and Infinite S1, including returning Sprites stored in older modules.
- Match backend IDs against the anonymous public FN Api catalog and the complete Fortnite.GG page, rejecting incomplete, duplicate, inconsistent, or ambiguous data.
- Preview current Epic level, permanent mastery, destination level, and stamp changes. Preserve permanent mastery when current XP has reset; represent unmastered level 5 as level 4 so it cannot falsely grant mastery on Fortnite.GG.
- Never remove absent Sprites. Never send a stamp field when Epic's stamp value is missing, invalid, or contains unsupported bits.
- Recheck ownership, selected fields, session expiry, and concurrent edits before saving. Use native one-field POSTs once each; verify afterward using read-only requests, and stop on partial or uncertain failures.
- Retain the custom compressor and existing locker protections. Bundle Sprite messages in all 13 supported languages and extend synthetic, network-free tests.

## 1.9.1

- Match the Import button's dimensions and baseline to the adjacent native locker button; position the Epic icon without changing the text line height.
- Support modern `GM.xmlHttpRequest` and legacy `GM_xmlhttpRequest` transports, preserving cancellation and request deadlines.
- Add GitHub update/download URLs and a matching metadata file for userscript-manager update checks.

## 1.9.0

- Expand the interface to 13 languages: English, Arabic, German, Spanish, Latin American Spanish, French, Italian, Japanese, Korean, Polish, Brazilian Portuguese, Russian, and Turkish.
- Detect regional language variants and fall back to the browser language or English.
- Bundle all interface translations locally, including status messages and errors.
- Use right-to-left dialog layout for Arabic and request cosmetic metadata in the detected language.

## 1.8.0

- Detect the installer's own Fortnite.GG locker from the page.
- Read and validate the creation date from the signed-in Epic account's Athena profile.
- Validate full profile responses and ensure both Epic profiles belong to the signed-in account.
- Support small collections, verified empty lockers, and larger first imports.
- Show the signed-in Epic account and destination locker before importing.
- Preview individual items and import only the selected additions while preserving existing locker entries.
- Refresh the locker after preview approval, submit once, and retry read-only confirmation checks after temporary errors.
- Keep the custom raw-DEFLATE compressor, foreground Epic login tab, compact preview, request cancellation, independent deadlines, session-expiry checks, and per-locker cross-tab lock.
- Include English and Italian UI text, documentation, MIT attribution, and a portable test suite using synthetic account fixtures.
