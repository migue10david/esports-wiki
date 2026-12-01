# Esports Wiki API

REST API for an esports wiki: games, regions, organizations, teams, tournaments, players and tournament results.

## Stack

| Concern         | Choice                                           |
| --------------- | ------------------------------------------------ |
| Framework       | NestJS 11 on Express                             |
| Database        | PostgreSQL with Drizzle ORM (postgres.js driver) |
| Validation      | `class-validator` / `class-transformer`          |
| API docs        | Swagger / OpenAPI 3                              |
| Tests           | Jest (unit) and Supertest (e2e)                  |
| Package manager | pnpm                                             |

## Requirements

- Node.js 20 or newer
- pnpm
- A PostgreSQL database

## Getting started

```bash
cp .env.example .env      # then fill in DATABASE_URL
pnpm install
pnpm db:migrate
pnpm start:dev
```

The application refuses to start when the environment is invalid, so a bad
`DATABASE_URL` fails at boot instead of during the first request.

## Configuration

| Variable       | Required | Default | Notes                        |
| -------------- | -------- | ------- | ---------------------------- |
| `DATABASE_URL` | yes      | —       | PostgreSQL connection string |
| `PORT`         | no       | `3000`  | HTTP port                    |

Environment variables are loaded and validated through `@nestjs/config`; see
`src/config/env.validation.ts`.

## Endpoints

The API is served under `/api`:

```text
http://localhost:3000/api
```

Two groups stay outside that prefix because they are infrastructure, not API
surface:

| Endpoint            | Purpose                                            |
| ------------------- | -------------------------------------------------- |
| `GET /health/live`  | Liveness. Answers without touching any dependency. |
| `GET /health/ready` | Readiness. Runs `select 1` against PostgreSQL.     |
| `GET /docs`         | Interactive Swagger UI.                            |
| `GET /docs-json`    | The OpenAPI document.                              |

`/health/ready` answers `503` when the database is unreachable. The response
carries a generic message; the driver error is logged so connection details are
never exposed.

### Resources

| Resource                | Base path                     |
| ----------------------- | ----------------------------- |
| Games                   | `/api/game`                   |
| Regions                 | `/api/region`                 |
| Organizations           | `/api/organization`           |
| Players                 | `/api/player`                 |
| Player history          | `/api/player-history`         |
| Team divisions          | `/api/team-division`          |
| Tournament series       | `/api/tournament-series`      |
| Tournaments             | `/api/tournament`             |
| Team tournament results | `/api/team-tournament-result` |

Every resource exposes `GET /`, `GET /:id`, `POST /`, `PATCH /:id` and
`DELETE /:id`. Health checks and Swagger describe themselves.

## Pagination and filters

List endpoints share the same pagination contract:

```text
?page=1&limit=20
```

`page` defaults to `1`, `limit` defaults to `20`, and `limit` cannot exceed
`100`. Responses wrap the rows and the pagination metadata:

```json
{
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```

Available filters:

| Endpoint                      | Filters                                            |
| ----------------------------- | -------------------------------------------------- |
| `/api/organization`           | `search`, `regionId`, `isActive`                   |
| `/api/team-division`          | `search`, `organizationId`, `gameId`, `isActive`   |
| `/api/tournament-series`      | `search`, `gameId`                                 |
| `/api/tournament`             | `search`, `gameId`, `seriesId`, `tier`, `status`   |
| `/api/team-tournament-result` | `teamDivisionId`, `tournamentId`, `placement`      |
| `/api/player`                 | `search`, `gameId`, `regionId`, `role`, `isActive` |
| `/api/player-history`         | `teamDivisionId`, `playerId`, `isActive`           |

For example:

```text
GET /api/team-division?page=1&limit=20&organizationId=<uuid>&isActive=true
```

## Input validation

Request bodies and query parameters are validated globally. Unknown properties
are rejected instead of silently ignored, so a typo returns `400` rather than a
half-applied update.

## Error responses

Every error, handled or not, returns the same envelope:

```json
{
  "statusCode": 400,
  "code": "BAD_REQUEST",
  "message": "Validation failed",
  "errors": ["name should not be empty"],
  "path": "/api/game",
  "timestamp": "2026-12-01T12:00:00.000Z"
}
```

`field` and `details` appear when the error is tied to a specific property.
Unexpected exceptions are logged and reduced to `500 Internal server error`, so
stack traces never reach the client.

Domain errors use stable codes. For example, a duplicate placement returns
`PLACEMENT_ALREADY_TAKEN` with `field: "placement"`, while a prize that exceeds
the pool returns `PRIZE_WON_EXCEEDS_POOL` or `TOTAL_PRIZE_EXCEEDS_POOL` with
`field: "prizeWon"`.

## Tournament results

Results are loaded as a draft. A tournament cannot have duplicate placements,
the accumulated prizes cannot exceed its `prizePool`, and finalizing requires
the accumulated prizes to equal the full `prizePool`:

```text
POST /api/team-tournament-result/tournament/<tournament-uuid>/finalize
```

After finalization, creating, updating or deleting results is rejected and the
tournament stores the finalization time in `resultsFinalizedAt`.

## Database

Tables are defined one file per table under `src/db/schema/` and exported from
`src/db/schema/index.ts`:

```ts
import { game } from './db/schema';
```

Generate and apply migrations:

```bash
pnpm db:generate
pnpm db:migrate
```

`drizzle.config.ts` loads `.env`, so the commands work without exporting
`DATABASE_URL` by hand.

## Scripts

| Command            | Description                           |
| ------------------ | ------------------------------------- |
| `pnpm start:dev`   | Watch mode                            |
| `pnpm build`       | Compile to `dist/`                    |
| `pnpm start:prod`  | Run the compiled build                |
| `pnpm lint`        | ESLint with type information          |
| `pnpm format`      | Prettier                              |
| `pnpm test`        | Unit tests                            |
| `pnpm test:e2e`    | End-to-end tests                      |
| `pnpm db:generate` | Generate a migration from the schemas |
| `pnpm db:migrate`  | Apply pending migrations              |

## Tests

```bash
pnpm test        # unit
pnpm test:e2e    # e2e
```

Unit tests cover the error filter contract, environment validation and the
database health indicator. End-to-end tests boot the real application module and
cover request validation, both health probes and the generated OpenAPI
document. E2e tests do not need a database: readiness is exercised against an
unreachable port.

## Project structure

```text
src/
├── common/          # shared filters, DTO helpers and transforms
├── config/          # environment validation
├── db/              # Drizzle provider, schema, shutdown hook
├── health/          # liveness and readiness probes
├── <resource>/      # controller, service, module and dto per resource
├── app.module.ts
├── main.ts          # bootstrap: prefix, shutdown hooks, Swagger
└── swagger.ts       # OpenAPI setup shared with the e2e suite
test/                # e2e suites
drizzle/             # generated migrations
```

## Known limitations

- No authentication or authorization: every endpoint is public.
- `search` passes the term to `ILIKE` without escaping `%` and `_`, so those
  characters act as wildcards.
- No CI pipeline; the checks above run locally.
- No `LICENSE` file is included yet.
