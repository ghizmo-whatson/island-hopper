# Report: 🏝️ Trip postcard: send greetings from your island hop

Issue: https://github.com/ghizmo-whatson/island-hopper/issues/1

Clarification resolved with the user: the emoji line is skipped by screen readers (`aria-hidden="true"`); the copied text still contains it.

| Criterion | Result | Evidence type | Evidence |
| --- | --- | --- | --- |
| 1. Button only with ≥1 stop | Met | test | `tests/component/Postcard.test.tsx` › "offers the button only when the trip has a stop" |
| 2. Exact example text; "1 stop, 0 regrets." | Met | test | `tests/unit/postcard.test.ts` (example line by line, singular); `Postcard.test.tsx` › "shows the example postcard…", "uses the singular sign-off for one stop" |
| 3. Live updates; closes when empty | Met | test | `Postcard.test.tsx` › "updates straight away and closes when the trip becomes empty", "closes when the trip is reset" |
| 4. Copy + status messages (success, failure, twice) | Met | test | `Postcard.test.tsx` › "copies the text and announces it, again on a second press", "says so when copying fails", "…clipboard is unavailable" |
| 5. Reload closes postcard, trip stays | Met | test | `tests/e2e/postcard.spec.ts` › "the postcard is closed after a reload but the trip stays" |
| 6. Keyboard only, 320 px, names, heading | Met | test | `postcard.spec.ts` › "opened and copied with the keyboard only", "at 320 CSS pixels wide … six-stop postcard does not overflow"; heading asserted via `getByRole('heading')` in component tests |
| 7. Existing tests pass, new tests, verify passes | Met | static | `verify.log`: 5 test files / 50 tests passed, 7 e2e passed, exit 0 (lint, typecheck, build included) |

## Files changed
- `src/lib/postcard.ts` (new), `src/components/Postcard.tsx` (new)
- `src/components/TripPanel.tsx`, `src/App.tsx`, `src/index.css`
- `tests/unit/postcard.test.ts`, `tests/component/Postcard.test.tsx`, `tests/e2e/postcard.spec.ts` (new)
- `.verification/issue-1/` (plan, tasks, verify.log, report)

## Commands
- `npm run verify` (baseline before changes: passed; after: passed, output in `verify.log`)

## Not verified
- No runtime screenshots/video were produced (no evidence walkthrough was requested).
- Actual screen-reader output was not tested; the emoji line is hidden via `aria-hidden` (asserted in a test).
- Repeat-announcement of the status relies on the message text changing (trailing NBSP); verified in jsdom, not with a real screen reader.
- Real clipboard copy verified only in Chromium (Playwright); other browsers untested.
