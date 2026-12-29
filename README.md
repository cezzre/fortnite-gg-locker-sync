<h1 align="center">🎒 Fortnite.GG Locker & Sprites Sync</h1>

<p align="center">
  <strong>Your Fortnite collection on Fortnite.GG, without ticking every item by hand.</strong><br>
  Sign in with Epic Games, look over what's new, and import it in a few clicks.
</p>

<p align="center">
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-1.15.0-7c3aed" alt="Version 1.15.0"></a>
  <a href="https://github.com/cezzre/fortnite-gg-locker-sync/actions/workflows/tests.yml"><img src="https://github.com/cezzre/fortnite-gg-locker-sync/actions/workflows/tests.yml/badge.svg?branch=main" alt="Tests"></a>
  <a href="#languages"><img src="https://img.shields.io/badge/languages-13-0ea5e9" alt="13 languages"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/preview-locker.webp" width="47.5%" alt="The locker preview: new emotes, outfits and pickaxes shown as cards, each with a checkbox, and an Import button">
  <img src="docs/preview-sprites.webp" width="50.1%" alt="The Sprite preview: new and improved Sprites are selected, while one that would go down a level is not">
</p>

<p align="center">
  <a href="#install">Install</a> &nbsp;·&nbsp;
  <a href="#how-to-use-it">How to use it</a> &nbsp;·&nbsp;
  <a href="#privacy">Privacy</a> &nbsp;·&nbsp;
  <a href="#faq">FAQ</a> &nbsp;·&nbsp;
  <a href="#under-the-hood">Under the hood</a>
</p>

---

This is a small browser script that adds an **Import** button to your own [locker](https://fortnite.gg/locker) and [Sprites](https://fortnite.gg/sprites) pages on Fortnite.GG. It reads what you own from Epic Games, compares it with your page, and shows you the difference.

| | |
| :--- | :--- |
| 👀 **See it first** | Every change appears in a preview. Nothing is saved until you confirm. |
| ✅ **Pick what you want** | Import everything, or only the items you select. |
| 🛡️ **Keep what you have** | Nothing is removed unless you select it and confirm. |
| 🧹 **Tidy up** | Find locker items you don't own on Epic, and remove the ones you choose. |
| 👻 **Sprites too** | Levels, mastery and stamps, including Sprites from earlier seasons. |
| 🎨 **Feels at home** | The previews use Fortnite.GG's own look. |
| 🌍 **Speaks your language** | 13 languages, chosen automatically. |

## Install

**1. Add a userscript manager to your browser**

This is the extension that runs the script. [Violentmonkey](https://violentmonkey.github.io/) and [Userscripts for Safari](https://github.com/quoid/userscripts) are good choices.

**2. Install the script**

Copy this link. You don't need to copy any code.

```text
https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/main/fortnite-locker-sync.user.js
```

- **Violentmonkey:** open the dashboard, click **+**, choose **Install from URL**, paste the link and confirm the installation.
- **Userscripts for Safari:** paste the link into the address bar. A page of code opens, and that's normal: stay on it, open the Userscripts extension popup and use its install prompt.

**3. Open your collection**

Sign in to Fortnite.GG and go to your [locker](https://fortnite.gg/locker) or your [Sprites](https://fortnite.gg/sprites). You'll see the new **Import** button.

<details>
<summary><strong>Updates and other userscript managers</strong></summary>

<br>

**Getting updates.** In Violentmonkey, turn on script update checks and automatic updates in the settings. Userscripts checks periodically and shows updates in its popup, where you may need to confirm them ([details](https://github.com/quoid/userscripts#metadata)).

**Coming from v1.9.0 or earlier?** Reinstall once from the link above. Those versions could not update themselves.

**Using another manager?** It must provide `GM.openInTab` and either `GM.xmlHttpRequest` or `GM_xmlhttpRequest`. Install from the same link, or with the manager's own option to install from a URL.

</details>

## How to use it

### Your locker

1. Click **Import** on your locker page.
2. Sign in on the Epic Games tab that opens.
3. Check that the **Epic account** and the **destination locker** are the right ones.
4. Choose the items to add and click **Import**.
5. When it's done, click **Reload** to see your updated locker.

Items without a name start unselected, so you can look at them before adding them.

A **star** marks items on your Fortnite.GG wishlist. They are removed from it once they have been added to your locker, so the star is struck through while the item is selected.

**Already in your locker** lists items that are still on your wishlist although your locker has them. Leave them selected to remove them from the wishlist, even if there is nothing new to import. Items that aren't on your Epic account start unselected, because you may still want them.

Emotes built into cosmetics you own are included. **Bundles you may own** lists bundles whose items you all have. Epic doesn't report bundles, so they start unselected: add the ones you want.

If your locker has items that aren't on your Epic account, the preview shows **Not owned on Epic**. Click **Show**, select the ones you want to take off your page and click **Remove**. They start unselected, so check first that you signed in to the right Epic account.

### Your Sprites

The steps are the same, starting from your Sprites collection page. The preview sorts the changes into three groups:

| Group | What it means | Selected? |
| :--- | :--- | :---: |
| **New** | Sprites that aren't in your collection yet. | Yes |
| **Improved** | Sprites that gain a level, mastery or a stamp. | Yes |
| **Going down** | Sprites that would lose a level, mastery or a stamp, because Epic reports less than Fortnite.GG. | No |

Hover over a Sprite to see its exact Epic level and XP, with the values before and after.

> [!TIP]
> You can cancel at any point before saving starts. After that, let it finish: the script is checking that everything arrived.

## Statistics, a separate script

[fortnite-stats.user.js](fortnite-stats.user.js) shows your own Fortnite statistics on Fortnite.GG. It is optional and works on its own, with or without the locker script. Install it the same way, from this link:

```text
https://raw.githubusercontent.com/cezzre/fortnite-gg-locker-sync/main/fortnite-stats.user.js
```

Choose **Statistics** in the Fortnite.GG menu, on any page, and sign in. It works even if your statistics are private, because you are signed in as yourself.

It opens on the current season. Pick another season from the bars, whose height is your level, or **All time**:

| Page | What it shows |
| :--- | :--- |
| **Any season** | Wins, K/D, eliminations, time played, level, Battle Pass, modes, ranks and the items you got |
| **Current season** | Also the items you used, what you played and who you played with recently |
| **All time** | Your totals, best seasons, most used items, best ranks and most frequent teammates |

Items link to their Fortnite.GG pages. For some seasons Epic's figures don't match the wins in your profile: if the difference is small the script calls them approximate, otherwise it shows only your level and wins.

Only you see this entry: the script adds it to your browser. If the script doesn't recognize the menu, look for the button on your locker page.

Epic reports totals, not individual matches, so there is no match list. The totals add up every mode, so they can differ from the ones shown in game.

It only reads: it never changes anything on Fortnite.GG or Epic Games. It asks for its own sign-in each time, and ends that session as soon as your data has been read.

## Privacy

- **Your password stays with Epic.** You type it on Epic's website, never in this script.
- **Your sign-in isn't stored.** The access token stays in memory and is only ever sent to Epic. As soon as your data has been read, the script asks Epic to end that session. If the request fails, the token expires on its own.
- **Your data goes where you'd expect.** The scripts talk only to the services below.

| Service | What it's for | What it receives |
| :--- | :--- | :--- |
| **Epic Games** | Sign-in, locker and Sprites; statistics in the separate script | Your Epic sign-in. The statistics script also sends the account IDs of the teammates it shows, to get their names |
| **Fortnite.GG** | Reading and updating your collection | Your Fortnite.GG session, the items you import and, for the locker, your Epic profile's creation date |
| **Fortnite-API** | Item names, categories and built-in emotes; mode names in the statistics script | Nothing about your account |
| **FN Api** (`prod.fn-api.cc`) | The public list of Sprites | Nothing about your account |

## FAQ

<details>
<summary><strong>Will it delete anything from my collection?</strong></summary>

<br>

Not on its own. Locker items are removed only if you select them under **Not owned on Epic** and click **Remove**. Sprites that Epic doesn't report stay where they are. Items you add to your locker are removed from your wishlist, and the preview marks them with a star. A Sprite can only go down in level, mastery or stamps if you select it yourself in the **Going down** group.

</details>

<details>
<summary><strong>Why does my Sprite show a different level?</strong></summary>

<br>

Fortnite.GG uses level 5 to mean "mastered", so it can't show the level and the mastery separately:

- A **mastered** Sprite is saved as level 5, even if its current Epic level is lower.
- A **level 5 Sprite you haven't mastered** is saved as level 4, so it isn't marked as mastered by mistake.

</details>

<details>
<summary><strong>Why can't I remove an item I don't own?</strong></summary>

<br>

The list includes only items that Epic would have reported if you owned them. Bundles, cars, Jam Tracks, instruments, banners and LEGO items are left out, so remove those on Fortnite.GG.

If Epic reports an item that Fortnite.GG doesn't recognize yet, you can see the list but **Remove** is turned off, because that item could be one of those listed.

</details>

<details>
<summary><strong>Why does Safari keep asking for permission?</strong></summary>

<br>

Safari asks once for each site the script contacts. Choose the option that always allows it, and the import continues on its own. To avoid the questions, allow Userscripts on all websites in Safari's extension settings. This gives the extension access to every site you visit.

</details>

<details>
<summary><strong>Can I use a different Epic account?</strong></summary>

<br>

Yes. Your Epic and Fortnite.GG sign-ins are separate, so choose the Epic account you want and check the names in the preview before confirming.

</details>

<details>
<summary><strong>It says the import could not be confirmed. What now?</strong></summary>

<br>

Reload the page and check your collection before trying again: the import may have worked. The script never submits the same change twice on its own.

If a Sprite import is interrupted, some Sprites may already be saved. Start a new import to see what's left.

</details>

<details>
<summary><strong>Where is the Import button for Sprites?</strong></summary>

<br>

On your Sprites collection page, not on the pages of individual Sprites. You also need to be signed in and viewing your own collection.

</details>

<details id="languages">
<summary><strong>Which languages are supported?</strong></summary>

<br>

English · العربية · Deutsch · Español · Español (Latinoamérica) · Français · Italiano · 日本語 · 한국어 · Polski · Português (Brasil) · Русский · Türkçe

The script follows the language of the Fortnite.GG page, then your browser's, and falls back to English.

</details>

Something not working? [Open an issue](https://github.com/cezzre/fortnite-gg-locker-sync/issues) with the message you saw and your browser and userscript manager. Leave out sign-in codes and account details.

## Under the hood

For the curious, and for anyone who wants to check the code. Each script is a single file: [fortnite-locker-sync.user.js](fortnite-locker-sync.user.js) and [fortnite-stats.user.js](fortnite-stats.user.js).

<details>
<summary><strong>How a locker import works</strong></summary>

<br>

1. The script reads the Epic `athena` and `common_core` profiles and maps their cosmetics to Fortnite.GG IDs. Built-in emotes and complete bundles are worked out from the public Fortnite-API and Fortnite.GG lists.
2. It reads your current locker and shows the new items in the preview.
3. After you confirm, it reads the locker again and adds your selection to that latest version, so changes made in the meantime are kept.
4. It submits one import through a hidden iframe, then checks the result with up to three reads. Only the reads are ever retried.
5. If you selected items marked as being on your wishlist, it removes them from it one at a time, checking the wishlist before each one. Each removal is sent once, then the result is checked.

A removal works the same way: it submits the latest locker without the items you selected, and succeeds only if they are gone when it checks.

If the page's HTML doesn't contain the complete locker, the script reads a hidden rendered copy instead. An edit made after step 3 cannot be accounted for.

The import link contains your profile creation date and the compressed cosmetic IDs, never the Epic access token.

</details>

<details>
<summary><strong>How a Sprite import works</strong></summary>

<br>

- **Seasons.** It reads the C7 S3, C7 S4, C7 Mini Season and Infinite S1 (C8 S1) modules, since returning Sprites may still live in an older one. A new season needs a script update.
- **Levels.** They come from the current XP thresholds: 0, 400, 1,000, 2,200 and 4,000.
- **Stamps.** First Edition and Victory Royale are supported. If Epic's value is missing or not recognized, your existing stamps are left alone.
- **Saving.** Each changed field is checked again right before it is saved, and sent once. If it changed in the meantime, the import stops and asks for a new preview.
- **Interruptions.** Sprites are saved one field at a time, so an interrupted import can be partial.

</details>

<details>
<summary><strong>Safety checks and limits</strong></summary>

<br>

- It runs only on your own collection, and rejects invalid or ambiguous links.
- Epic's profiles must be complete and belong to the account that signed in.
- Incomplete, duplicate or inconsistent data stops the import. An empty locker is accepted only when the page explicitly says it is empty.
- The Fortnite.GG catalog must contain at least 20,000 valid entries.
- The encoded locker must fit within 31,000 characters. If it is too large, select fewer items.
- The Epic session must have at least 30 seconds left before saving starts.
- Where the browser supports Web Locks, two tabs cannot import into the same collection at once.

</details>

<details>
<summary><strong>About the client credentials in the source</strong></summary>

<br>

The script contains two static OAuth client credentials, which identify Epic's own apps. They are not user secrets, and are separate from the access token created when you sign in.

</details>

<details>
<summary><strong>Development and tests</strong></summary>

<br>

You only need Node.js. There is nothing to install or build.

```sh
node --check fortnite-locker-sync.user.js
node --check fortnite-stats.user.js
node tests/userscript.test.cjs
node tests/stats.test.cjs
```

The suites have 60 and 14 check groups and also run on GitHub for every push to `main` and every pull request. They use synthetic accounts and never sign in or perform a live import, so layout and userscript manager behavior need testing in a real browser.

For a release, increase `@version` and copy the complete userscript header into the script's `.meta.js` file. The tests reject a mismatch.

</details>

## Credits

- Locker sync is adapted from [ItsReepze/fngg-locker-importer v4.1.1](https://github.com/ItsReepze/fngg-locker-importer).
- Item names come from [Fortnite-API](https://fortnite-api.com/), and Sprite definitions from [FN Api](https://fn-api.cc/docs).
- Epic's services are documented by the community in [FortniteEndpointsDocumentation](https://github.com/LeleDerGrasshalmi/FortniteEndpointsDocumentation), including the [current Sprite modules](https://github.com/LeleDerGrasshalmi/FortniteEndpointsDocumentation/pull/562).
- The Epic Games logo comes from [Simple Icons](https://simpleicons.org/).

Released under the [MIT license](LICENSE), with the original copyright notice kept in the script and the license file.

<sub>This is an unofficial project, not affiliated with or endorsed by Epic Games or Fortnite.GG. The screenshots use an example account; Fortnite artwork belongs to Epic Games.</sub>
