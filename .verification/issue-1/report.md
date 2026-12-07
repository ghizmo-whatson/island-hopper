# Evidence: 🏝️ Trip postcard: send greetings from your island hop

Issue: https://github.com/ghizmo-whatson/island-hopper/issues/1

Run: 2026-12-07, branch `issue-1`, `/deliver-item 1`, Claude Sonnet 5.5.

Decision from the user: screen readers skip the emoji line (`aria-hidden="true"`).

| # | Criterion | Result | Evidence type | Evidence |
| --- | --- | --- | --- | --- |
| 1 | Button only when the trip has a stop, in My Trip | Met | test, runtime | `tests/component/Postcard.test.tsx` "offers Write my postcard in My Trip only when there is a stop"; `screenshots/empty-trip-*.png`, `postcard-*.png` |
| 2 | Exact example, line by line; singular for one stop | Met | test, runtime | `tests/unit/postcard.test.ts` (both tests); component "shows the example postcard…" and "follows the trip…"; `screenshots/postcard-*.png` |
| 3 | Updates on add, remove, reorder; closes when empty | Met | test, runtime | component "follows the trip…", "closes when the last stop is removed…", "closes when the trip is reset"; `screenshots/reordered-*.png` |
| 4 | Copy puts text on the clipboard; success and failure messages | Met | test, runtime | `tests/e2e/postcard.spec.ts` "copies the postcard to the real clipboard…" (Chromium); component "copies the text and announces it, again on a second press", "says how to copy by hand when copying fails"; `screenshots/copied-*.png`, `copy-failed-*.png` (failure simulated) |
| 5 | Reload closes the postcard and keeps the trip | Met | test, runtime | e2e "…and a reload closes it"; `screenshots/after-reload-*.png` |
| 6 | Keyboard and 320 px; clear button names; heading | Met | test, runtime | e2e "all six stops fit, and the keyboard can open and copy the postcard"; component tests query the buttons and heading by role and name; `screenshots/six-stops-small-screen.png` |
| 7 | Existing tests pass, new tests, `npm run verify` passes | Met | test, static | `verify.log`: lint and type-check without errors, `Tests  48 passed (48)`, e2e `6 passed` |

In `verify.log`, the local checkout path is replaced with `<repo>`; nothing else is edited.

## Files changed

- `src/lib/postcard.ts` (new), `src/components/Postcard.tsx` (new)
- `src/components/TripPanel.tsx`, `src/App.tsx`, `src/index.css`
- `tests/unit/postcard.test.ts`, `tests/component/Postcard.test.tsx`, `tests/e2e/postcard.spec.ts`, `tests/evidence/issue-1.spec.ts` (all new)

## Commands run

- `npm run verify` (before the change, and after: `verify.log`)
- `npm run evidence -- tests/evidence/issue-1.spec.ts`

## Not verified or not done

- No real screen reader was used. Repeat announcements are tested as the status emptying and refilling.
- Clipboard behaviour was checked in Chromium only.
- The videos were recorded but not watched; only some screenshots were looked at.
- No new runtime dependencies or network requests were added (by code review; not measured).
- `transcript.md` (asked for by the issue) is not included: committed transcripts are public, so that is left to the user.
- The Reflection issue in apm-marketplace was not raised.

## Note

The status message sits at the top of My Trip, so on a small screen it can be out of view when **Copy postcard** is pressed.
