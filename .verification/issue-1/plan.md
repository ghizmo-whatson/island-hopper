# Plan: issue #1 Trip postcard

Clarification (answered by user): the emoji line is decorative; screen readers skip it (`aria-hidden`). It stays visible and in the copied text.

## How each requirement is met
- Pure logic in new `src/lib/postcard.ts`: `postcardLines(trip)` returns the 4 lines (FR-2); `postcardText` joins with `\n`. Derived from trip, no storage (FR-3, FR-5).
- `src/components/TripPanel.tsx`: **Write my postcard** button when trip has >=1 stop (FR-1). Local `postcardOpen` state; closes during render when the trip is empty (AC3). Postcard section has heading "Greetings from Cyprus!", route, aria-hidden emoji line, sign-off, and **Copy postcard** button (FR-4).
- `src/App.tsx`: `handleCopyPostcard` uses `navigator.clipboard.writeText`; sets status "Postcard copied." or the failure message. Status is cleared then re-set so a repeat copy re-announces.
- `src/index.css`: postcard styles, wrapping at 320 px.
- No new dependencies, no network.

## Tests per criterion
| AC | Test |
| --- | --- |
| 1 | component: no button when empty, button with stop |
| 2 | unit `tests/unit/postcard.test.ts` + component: exact lines, 1-stop sign-off |
| 3 | component: add/remove/reorder updates; empty closes |
| 4 | component: clipboard content + status; failure status; repeat announces |
| 5 | e2e: reload closes postcard, trip kept |
| 6 | component: keyboard open/copy, heading role; e2e at 320 px no horizontal overflow |
| 7 | `npm run verify` |
