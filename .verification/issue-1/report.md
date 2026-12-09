# Issue #1: 🏝️ Trip postcard: send greetings from your island hop

https://github.com/ghizmo-whatson/island-hopper/issues/1

| # | Criterion | Result | Evidence type | Evidence |
| --- | --- | --- | --- | --- |
| 1 | No **Write my postcard** button for an empty trip; present with ≥1 stop | Met | test | `tests/component/Postcard.test.tsx` › "offers the postcard only when the trip has a stop"; e2e `journey.spec.ts` › "write a postcard, copy it…" (button count 0 first) |
| 2 | Nicosia, Troodos, Paphos shows the example line by line; one stop reads "1 stop, 0 regrets." | Met | test | `tests/unit/postcard.test.ts` (example, singular, order); `Postcard.test.tsx` › "shows the example postcard line by line", "uses the singular sign-off for one stop" |
| 3 | Open postcard updates on add/remove/reorder; closes when trip empties | Met | test | `Postcard.test.tsx` › "updates when stops change and closes when the trip becomes empty" |
| 4 | **Copy postcard** puts text on clipboard, status "Postcard copied."; failure message on error | Met | test | `Postcard.test.tsx` › "copies the postcard text and announces it…", "reports when copying fails"; e2e reads real clipboard |
| 5 | After reload postcard is closed, trip remains | Met | test | e2e `journey.spec.ts` › "write a postcard, copy it, and find it closed after a reload"; component › "is not saved…" |
| 6 | Keyboard only / 320 px: open and copy; clear button names; postcard has a heading | Met | test | `Postcard.test.tsx` › "can be opened and copied with the keyboard" (role/name queries, heading); e2e › "postcard at 320 CSS pixels wide" (six stops, no horizontal overflow, copy works) |
| 7 | Existing tests pass, new tests cover postcard, `npm run verify` passes | Met | static | `.verification/issue-1/verify.log` exits 0: lint, type-check, vitest, build, 6 Playwright tests all pass |

Edge case "Copy twice announces again": covered in the component copy test (status text differs between presses, via an alternating zero-width suffix). Not verified with a real screen reader.

## Files changed
- `src/lib/postcard.ts` (new): pure `buildPostcard` / `postcardText`
- `src/components/PostcardView.tsx` (new)
- `src/components/TripPanel.tsx`: Write/Close buttons, open state (not persisted), focus handling
- `src/App.tsx`: clipboard copy and status messages
- `src/index.css`: postcard styles
- `tests/unit/postcard.test.ts`, `tests/component/Postcard.test.tsx` (new); `tests/e2e/journey.spec.ts` (two tests added)

## Commands run
- `npm run verify` (baseline before changes: passed)
- `npm run verify > .verification/issue-1/verify.log 2>&1` (passed)

## Not verified / decisions
- **[NEEDS CLARIFICATION] emoji for screen readers** is unresolved in the issue. I hid the emoji line with `aria-hidden` (matching how the app treats emojis in the stop list); the copied text still includes it. Easy to reverse.
- Added a **Close postcard** button (not in the issue) so keyboard users can dismiss it.
- No runtime screenshots/video were produced (`npm run evidence` was not run).
- Screen-reader behaviour was not tested manually.
