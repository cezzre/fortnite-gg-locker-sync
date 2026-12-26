# Changelog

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
