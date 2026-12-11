# Plan: Issue #1 Trip postcard

Decision on the open question: the emoji line is `aria-hidden="true"` (decorative); copied text still includes it.

## Design
- `src/lib/postcard.ts`: pure `buildPostcardLines(trip)` -> `{heading, route, emojis, signOff}` and `postcardText(trip)` (lines joined by `\n`). Uses `findDestination` and `formatStopCount` ("N stops, 0 regrets."). Derived from the trip, no stored state (FR-3, FR-5).
- `src/components/Postcard.tsx`: heading `h3` "Greetings from Cyprus!", route, emoji line (aria-hidden), sign-off, **Copy postcard** button.
- `src/components/TripPanel.tsx`: **Write my postcard** button when `trip.length > 0`; local `postcardOpen` state (not persisted). Postcard rendered only while open and trip non-empty; open state is cleared when the trip becomes empty (remove last / reset), so it never reappears.
- `src/App.tsx`: `handleCopyPostcard(text)` uses `navigator.clipboard.writeText`; announces "Postcard copied." or "Couldn't copy. Select the text and copy it yourself." in the existing `role="status"` region. Repeat announcements: an identical message gets a trailing NBSP so the live region text changes.
- `src/index.css`: postcard styles, wrapping long routes (`overflow-wrap`), fits 320 px.

## Criteria -> proof
1. Button visibility: component test `tests/component/App.test.tsx` (postcard block).
2. Exact text, single stop: unit `tests/unit/postcard.test.ts` + component test; e2e at desktop.
3. Live update / closes when empty: component test (add, reorder, remove, reset).
4. Copy success/failure, twice: component tests with mocked clipboard.
5. Reload: e2e test in `tests/e2e/postcard.spec.ts`.
6. Keyboard / 320 px / names / heading: e2e (keyboard only, 320 px no horizontal scroll with all six stops) + component heading query.
7. `npm run verify` -> `verify.log`.
