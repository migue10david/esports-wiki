# Player Module Hardening
Objective: Align Player CRUD contracts and safeguards with Region while preserving player history. Branch: `feat/auth`.
Delivery: `ask-on-risk`; chain strategy: `stacked-to-main`; initial forecast ~360 authored changed lines, actual T1-T3 work-unit total 689 (additions plus deletions, generated files excluded). Test runner: `pnpm test --runInBand`.

## Specs

### S1 — Harden Player to the established Region standard
User request: “ahora haz un plan para el modulo de player en el backend hacer lo mismo que hicimos con region para ponerlo solido”

Acceptance criteria:
- Apply the established Region patterns to the Player module without changing unrelated modules or behavior.
- Keep Player's existing search, filters, pagination, and row fields unless a specific defect requires a documented change.
- Expose explicit typed service results, stable domain errors, and documented response DTOs consistent with Region.
- Checks: focused Player tests, `pnpm test --runInBand`, `pnpm build`, and `git diff --check`.

### S2 — Match Region's access policy
Accepted scope: public reads; `ADMIN` and `EDITOR` may create or update; only `ADMIN` may delete.

Acceptance criteria:
- Protect Player mutations with `JwtAuthGuard` and `RolesGuard`, using the same role matrix as Region.
- Wire `AuthModule` into `PlayerModule` so guards can resolve their dependencies.
- Keep read endpoints public.
- Checks: tests prove unauthenticated and unauthorized writes are rejected, permitted roles succeed, and reads remain public.

### S3 — Standardize Player API and validation behavior
Accepted scope: use the Region API conventions for Player.

Acceptance criteria:
- Single-record create/read/update/delete responses use the standard `{ data }` envelope; collection responses keep `{ data, meta }`.
- Explicitly project the existing Player response fields: `id`, `slug`, `nickname`, `realName`, `gameId`, `regionId`, `birthday`, `isActive`, `role`, and `extraData`.
- Return stable Player domain error codes for not-found and duplicate-slug cases.
- Reject empty PATCH bodies with a coded 400 response.
- Document the endpoints, roles, responses, and errors with the existing Swagger helpers.
- Checks: tests pin response shape, field projection, duplicate/not-found/empty-update behavior, and current list filters/pagination.

### S4 — Preserve player history on removal
Accepted scope: preserve history and deactivate the Player record instead of physically deleting it.

Acceptance criteria:
- `DELETE /player/:id` sets `isActive` to `false` and returns the deactivated Player.
- A missing Player returns the standard coded not-found response.
- Do not delete or modify `player_history` records.
- Checks: tests verify the row remains, is inactive, and its associated history remains unchanged; inspect generated SQL behavior and run the full backend suite.

### S5 — Enrich Player reads with related names
User request: “haz los cambios en el backend y continua al paso 3 del frontend”

Acceptance criteria:
- Player list and detail reads expose `gameName` and nullable `regionName`.
- The query uses joins without removing players that have no region.
- Existing mutation behavior remains unchanged.
- Checks: focused Player tests, full backend tests, build, and diff check.

## Tasks
- T1 — S2, inline, verified (RED: 7 authorization cases failed because writes were unguarded and AuthModule was absent; GREEN: focused controller suite 10/10), commit: `30ca038`; Risk: item 2 (authentication and authorization).
- T2 — S1/S3, inline, verified (RED: 9/17 expected contract assertions failed; GREEN: focused tests 17/17 and full suite 35/35), commit: `ae218b6`; Risk: item 3 (public API contract).
- T3 — S4, inline, verified (RED: both deactivation cases failed against physical delete; GREEN: focused tests 19/19 and full suite 37/37), commit: `9b195c0`; Risk: item 1 (existing persisted records and history).
- T4 — S1-S4, inline, verified (focused Player tests 19/19; full suite 37/37; build and diff check passed), commit: N/A (verification-only closure).
- T5 — S5, inline, verified (focused Player tests 9/9; full suite 50/50; build and diff check passed); Risk: item 3 (public API contract).

## Log
- L1 (2026-12-08): “ahora haz un plan para el modulo de player en el backend hacer lo mismo que hicimos con region para ponerlo solido”
- L2 (2026-12-08): “me parece bien comencemos” — accepted the Region-style role matrix and preserving player history by deactivating the Player instead of deleting it.
- L3 (2026-12-08): “si hay que desactivarlo para avanzar hagamoslo” — authorized disabling RDD for the backend clone only; verified clone-local mode is off while global mode remains on.
- L4 (2026-12-08): Mapping found Player CRUD has no guards or Player-specific tests, and `player_history.player_id` is non-null with `ON DELETE NO ACTION`; `PlayerModule` must import `AuthModule` to use Region-style guards.
- L5 (2026-12-08): T1 RED observed 7 failing authorization expectations: unauthenticated writes returned success and disallowed roles were accepted; after importing `AuthModule` and applying the Region guard matrix, `pnpm test --runInBand src/player/player.controller.spec.ts` passed 10/10. Commit `30ca038` contains the change.
- L6 (2026-12-08): Completed the previously authorized Region `ON DELETE SET NULL` migration as separate commit `850ff43`; no personal `.vscode/` or pre-existing `odd/tasks/auth.md` files were included.
- L7 (2026-12-08): T2 RED observed 9/17 expected API contract assertions failing (raw rows leaked unprojected fields, response envelopes were absent, errors lacked domain codes, and empty PATCH reached Drizzle). After implementation, focused Player tests passed 17/17; the complete suite passed 35/35 across 6 suites, `pnpm build` and `git diff --check` passed. The health-check suite logs its expected mocked DB auth failure while passing.
- L8 (2026-12-08): T2 is contained in commit `ae218b6`.
- L9 (2026-12-08): The actual T1-T2 authored changed-line count is 628, exceeding the ~400-line `ask-on-risk` threshold; a chain strategy decision is required before the next work-unit commit.
- L10 (2026-12-08): “PRs apilados hacia main (Recomendado)” — selected stacked PRs to main as the future delivery strategy. No PR creation or push is authorized by this selection.
- L11 (2026-12-08): T3 RED observed both history-preserving deactivation tests failing because remove() physically deleted the Player row. After changing remove() to update only `player.isActive=false`, the focused Player tests passed 19/19 and full suite 37/37; `pnpm build` and `git diff --check` passed.
- L12 (2026-12-08): T3 is contained in commit `9b195c0`.
- L13 (2026-12-08): Feature checks are complete: 6 suites/37 tests pass, backend build passes, and diff check passes. The health-indicator test logs its expected mocked authentication failure. No Player schema change or database migration was required; removal now updates only the Player row's `isActive` flag.
- L14 (2026-12-09): User requested Game and Region names in Player GET responses before continuing the frontend Player form. The existing OrganizationService join pattern is being reused; mutation responses keep their existing single-table return behavior.
- L15 (2026-12-09): T5 completed the Player GET enrichment with `gameName` and nullable `regionName`; focused tests, full suite, build, and diff check passed. Mutation responses intentionally retain null related names because they use single-table `returning()`.
