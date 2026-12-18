# Plan: issue 11, Route distance

## Decisions
- **D1 (confirmed)**: a trip with fewer than two stops shows no distance. Answer by ghizmo-whatson: https://github.com/ghizmo-whatson/island-hopper/issues/11#issuecomment-7841661511 (confirms comment 7838665506).
- D2: new pure module `src/lib/distance.ts`: `haversineKm` (R = 6371 km), `tripDistanceKm(trip)` (sum of unrounded legs), `formatDistance(trip)` -> `""` or `Distance: ~N km` (rounded once at the end).
- D3: `TripPanel` renders `<p className="trip__distance" aria-live="polite" aria-atomic="true">` that is always in the DOM and empty when there is no distance. It is NOT `role="status"`, so existing `getByRole('status')` tests and the status wording stay unchanged. Because the region persists, a changed text is announced and a disappearing text is not.
- D4: the line sits on its own row under the header (`flex-basis: 100%`), so it wraps at 320 px. Text uses `--ink-muted`/body ink on white, the same as the panel body text. No new dependencies.
- Affected files: `src/lib/distance.ts` (new), `src/components/TripPanel.tsx`, `src/index.css`, `tests/unit/distance.test.ts` (new), `tests/component/App.test.tsx`, `tests/e2e/journey.spec.ts` (new test appended), `tests/evidence/issue-11.spec.ts` (new).

## Scenarios
Format: start -> action -> expected | test | evidence.
| # | Scenario | Start | Action | Expected | Test | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | AC1 empty | empty trip | load | no "Distance" text; live region empty | component + e2e | runtime + test |
| S2 | D1 single stop | empty | add Nicosia | no distance | unit + component | runtime + test |
| S3 | AC2 / FR-1,2,3 | empty | add Nicosia, Paphos, Troodos | "Distance: ~142 km" | unit + component + e2e | runtime + test |
| S4 | AC3 | N,P,T (~142) | Move Troodos up, no reload | "Distance: ~97 km" | component + e2e | runtime + test |
| S5 | AC4a | N,P,T | remove Paphos | "~51 km" | component + e2e | runtime + test |
| S6 | AC4b | N,P,T (fresh) | remove Nicosia | "~46 km" | component + e2e | runtime + test |
| S7 | AC5 | N,P (~97) | add Troodos, then Larnaca | "~142 km", then "~210 km" | component + e2e | runtime + test |
| S8 | AC6 | N,T,P after move (~97) | reload | still "~97 km", order N,T,P | e2e | runtime + test |
| S9 | AC7a | N,P,T | click Reset trip | confirmation shown, "~142 km" stays | component + e2e | runtime + test |
| S10 | AC7b | N,P,T, confirming | Cancel | "~142 km" still shown | component + e2e | runtime + test |
| S11 | AC7c | N,P,T, confirming | Yes, reset trip, then reload | distance gone, still gone after reload | component + e2e | runtime + test |
| S12 | AC8 | N,P | add Troodos | live region (`aria-live=polite`, not role=status) text becomes "~142 km"; status text still exactly "Added Troodos to My Trip." | component | test (DOM check only: it cannot show what a screen reader says) |
| S13 | AC8 no change | N,P,T | any action that doesn't change distance (reload/Cancel) | live region text unchanged | component | test |
| S14 | AC8 disappear | N,P | remove one stop / reset | live region empty (nothing announced), status wording unchanged | component | test |
| S15 | FR-2 rounding | N,P,T | compute | 142 (sum of rounded legs would be 143) | unit | test |
| S16 | Edge six stops | add N, L, M, P, T, A in order | - | "~303 km" | unit + e2e | runtime + test |
| S17 | Edge 320 px | six stops at 320 px | - | full text visible, no horizontal page scroll, not clipped, contrast >= body text | e2e (scrollWidth, bounding box, computed colour) | runtime (small-screen) + test |
| S18 | NFR offline/no deps | - | pure computation, no network | no new deps in package.json diff | verify + git diff | static |
| S19 | NFR | - | `npm run verify` | passes; existing tests untouched | verify.log | static |
| S20 | Edge: stored unknown ids | corrupt storage | load | no crash (existing sanitize) | existing tests | test |
