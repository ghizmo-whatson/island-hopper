# Plan: Trip postcard (#1)

Clarification (answered by the user before any code): screen readers **skip** the emoji line (`aria-hidden`).

| Requirement | How | Tests that prove it |
| --- | --- | --- |
| FR-1 | **Write my postcard** button in `TripPanel` when the trip has stops (AC1) | component |
| FR-2 | Pure `buildPostcard(trip)` in `src/lib/postcard.ts`, rendered by `src/components/Postcard.tsx` (AC2) | unit, component, e2e |
| FR-3 | Postcard derived from `trip` on every render; open flag cleared when the trip is empty (AC3) | component |
| FR-4 | `navigator.clipboard.writeText`; `App` clears the status, then sets it shortly after, so a repeat copy is announced again (AC4) | component, e2e |
| FR-5 | Open flag is component state only, never stored (AC5) | e2e |
| Accessibility, 320 px | Native buttons, `h3` heading, wrapping lines (AC6) | e2e |
| Existing behaviour | `npm run verify` (AC7) | verify.log |

Files: `src/lib/postcard.ts`, `src/components/Postcard.tsx`, `src/components/TripPanel.tsx`, `src/App.tsx`, `src/index.css`, tests, and an evidence walkthrough.
