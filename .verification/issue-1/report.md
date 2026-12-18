# Report: issue #1 🏝️ Trip postcard: send greetings from your island hop
https://github.com/ghizmo-whatson/island-hopper/issues/1

Clarification resolved with the user: the emoji line is `aria-hidden` (screen readers skip it; still visible and copied).

| Criterion | Result | Evidence type | Evidence |
| --- | --- | --- | --- |
| 1. Button only with >=1 stop | Met | test | `tests/component/Postcard.test.tsx` "offers Write my postcard only when the trip has a stop" |
| 2. Exact example; "1 stop, 0 regrets." | Met | test | `tests/component/Postcard.test.tsx` "shows exactly the example postcard line by line", "uses the singular sign-off"; `tests/unit/postcard.test.ts` |
| 3. Live update; closes when empty | Met | test | `tests/component/Postcard.test.tsx` "updates straight away and closes when the trip is empty" |
| 4. Copy + status messages (incl. failure, repeat) | Met | test | `tests/component/Postcard.test.tsx` "copies the postcard text and announces it each time", "reports a failed copy" |
| 5. Closed after reload, trip kept | Met | test | `tests/e2e/journey.spec.ts` "the postcard works at 320 px, and is closed after a reload..." (real reload); component remount test |
| 6. Keyboard, 320 px, names, heading | Met | test | component "can be opened and copied with the keyboard only" (Enter on focused buttons; focus set with `.focus()`, not Tab traversal); e2e at 320 px with all six stops, no horizontal overflow; heading is `h3` "Greetings from Cyprus!" |
| 7. Existing tests pass, new tests, verify passes | Met | static | `verify.log`: "Test Files 5 passed (5)", "Tests 51 passed (51)", "5 passed" (e2e); exit code 0 |

## Files changed
- `src/lib/postcard.ts` (new), `src/components/TripPanel.tsx`, `src/App.tsx`, `src/index.css`
- `tests/unit/postcard.test.ts` (new), `tests/component/Postcard.test.tsx` (new), `tests/e2e/journey.spec.ts`
- `.verification/issue-1/` (plan, tasks, verify.log, report)

## Commands run
`gh issue view 1`; `npm run verify` before changes (passed) and after (passed, output in `verify.log`).

## Not verified
- No screenshots/video (`npm run evidence`); runtime evidence is via Playwright e2e only.
- Real clipboard in a real browser: copy is tested against the jsdom clipboard stub and a mocked rejection.
- Actual screen reader announcement; the repeat announcement relies on clearing then re-setting the live region (tested as DOM changes).
- Minor: the copy status is set 50 ms after copying, so another status update in that window could be overwritten.
