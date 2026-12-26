# Changelog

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
