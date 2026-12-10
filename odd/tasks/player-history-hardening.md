# PlayerHistory hardening
Objective: harden the PlayerHistory API before frontend integration.
Branch: feat/auth; delivery: reviewable work unit; test runner: pnpm test

## Specs

1. **S1 — Authorization and contract.** The PlayerHistory API must follow the existing Player and Organization policy: public reads, ADMIN/EDITOR create and update, and ADMIN logical deactivation. Single-resource responses use `{ data }`; list responses preserve `{ data, meta }`.
2. **S2 — History preservation.** Deactivation must set `isActive=false` without physically deleting the PlayerHistory row.
3. **S3 — Validation and service behavior.** Empty updates are rejected, not-found responses remain explicit, and existing pagination filters remain available.
4. **S4 — Verification.** Add controller and service regression tests for authorization metadata, response envelopes, pagination/filtering, empty updates, and logical deactivation.
5. **S5 — Membership states.** User requirement: "puede pertenecer a otra TeamDivision pero no puede estar en el mismo estado en las dos, por ejemplo en una esta inactivo y en la otra esta en prestamo". Use `ACTIVE`, `LOAN`, and `INACTIVE` relationship statuses, while `isActive` identifies current relationships. Current relationships for one player may not duplicate a status; historical inactive rows remain preserved.

## Tasks

- T1 | S1-S3 | inline | done | Hardened controller/module/service and DTO response contract | focused tests passed
- T2 | S4 | inline | done | Added PlayerHistory controller/service regression tests | 15/15 focused; 65/65 full suite
- T3 | S5 | inline | done | Added relationship status enum, migration, validation, and duplicate-current-state protection | 16/16 focused; 66/66 full suite; build passed

## Log

- L1 (2026-12-09): User requested improving a backend feature and implementing it in the frontend.
- L2 (2026-12-09): User confirmed PlayerHistory, the existing role policy, and an initial frontend using Player and Team Division IDs.
- L3 (2026-12-09): PlayerHistory now follows the Player/Organization policy: public reads, ADMIN/EDITOR create/update, ADMIN logical deactivation, standard `{ data }` envelopes, stable error codes, and Swagger contracts.
- L4 (2026-12-09): Backend verification passed: PlayerHistory focused tests 15/15, full suite 65/65, build, and diff check. The health test logs its expected mocked database authentication failure.
- L5 (2026-12-09): User requirement: "puede pertenecer a otra TeamDivision pero no puede estar en el mismo estado en las dos, por ejemplo en una esta inactivo y en la otra esta en prestamo". Reopen PlayerHistory hardening for relationship statuses and current-state uniqueness.
- L6 (2026-12-09): Added `ACTIVE`, `LOAN`, and `INACTIVE` statuses, a partial unique index for current player/status pairs, conflict error `PLAYER_HISTORY_CURRENT_STATUS_ALREADY_USED`, and migration `drizzle/0012_violet_korvac.sql`. Database migration application remains an environment operation.
