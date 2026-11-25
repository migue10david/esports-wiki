<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://coveralls.io/github/nestjs/nest?branch=master" target="_blank"><img src="https://coveralls.io/repos/github/nestjs/nest/badge.svg?branch=master#9" alt="Coverage" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ pnpm install
```

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Database

The application is configured for PostgreSQL with Drizzle ORM. Set the connection string before running the application or database commands:

```bash
export DATABASE_URL="postgresql://user:password@localhost:5432/esports_wiki"
```

Define each table in its own file under `src/db/schema/`, export it from `src/db/schema/index.ts`, then generate and apply migrations:

```text
src/db/schema/
├── game.schema.ts
└── index.ts
```

Schemas can be imported from the directory index:

```ts
import { game } from './db/schema';
```

```bash
pnpm run db:generate
pnpm run db:migrate
```

Incoming request DTOs are validated globally with `class-validator` and transformed with `class-transformer`. Properties without validation decorators are rejected.

### Pagination and filters

`GET /api/organization` and `GET /api/team-division` use the same pagination format:

```text
?page=1&limit=20
```

The default page is `1`, the default limit is `20`, and the maximum limit is `100`. Responses include `data` and:

```json
{
  "page": 1,
  "limit": 20,
  "total": 0,
  "totalPages": 0
}
```

Available filters:

- `/api/organization`: `search`, `regionId`, `isActive`
- `/api/team-division`: `search`, `organizationId`, `gameId`, `isActive`
- `/api/tournament-series`: `search`, `gameId`
- `/api/tournament`: `search`, `gameId`, `seriesId`, `tier`, `status`
- `/api/team-tournament-result`: `teamDivisionId`, `tournamentId`, `placement`
- `/api/player`: `search`, `gameId`, `regionId`, `role`, `isActive`
- `/api/player-history`: `teamDivisionId`, `playerId`, `isActive`

For example:

```text
GET /api/team-division?page=1&limit=20&organizationId=<uuid>&isActive=true
```

Tournament Series uses the same pagination response and can be filtered by game:

```text
GET /api/tournament-series?page=1&limit=20&gameId=<uuid>&search=world
```

Tournament supports optional series and competition metadata:

```json
{
  "slug": "world-championship-2026",
  "name": "World Championship 2026",
  "gameId": "<game-uuid>",
  "seriesId": "<series-uuid>",
  "tier": "S",
  "startDate": "2026-09-01",
  "endDate": "2026-09-30",
  "prizePool": 1000000.0,
  "currency": "USD",
  "location": "Seoul",
  "format": "Double elimination",
  "status": "upcoming",
  "extraData": {}
}
```

Team tournament results record a team's placement and optional prize:

```json
{
  "teamDivisionId": "<team-division-uuid>",
  "tournamentId": "<tournament-uuid>",
  "placement": 1,
  "prizeWon": 100000.0
}
```

Results are loaded as a draft. A tournament cannot have duplicate placements,
the accumulated prizes cannot exceed its `prizePool`, and finalization requires
the accumulated prizes to equal the full `prizePool`:

```text
POST /api/team-tournament-result/tournament/<tournament-uuid>/finalize
```

After finalization, creating, updating, or deleting results is rejected. The
tournament stores the finalization time in `resultsFinalizedAt`.

Errors identify the affected field with a stable `code`. For example, a
duplicate placement returns `PLACEMENT_ALREADY_TAKEN` with `field: "placement"`,
while an excessive prize returns `PRIZE_WON_EXCEEDS_POOL` or
`TOTAL_PRIZE_EXCEEDS_POOL` with `field: "prizeWon"`.

Players use a game-specific text role and support optional region, birthday,
and metadata:

```json
{
  "slug": "faker",
  "nickname": "Faker",
  "realName": "Lee Sang-hyeok",
  "gameId": "<game-uuid>",
  "regionId": "<region-uuid>",
  "birthday": "1996-05-07",
  "isActive": true,
  "role": "Mid",
  "extraData": {}
}
```

Players can be listed with the standard pagination and filters:

```text
GET /api/player?page=1&limit=20&gameId=<uuid>&role=Mid&isActive=true
```

Player history records team membership periods. `joinDate` is required,
`leaveDate` is optional, and multiple historical periods are allowed:

```json
{
  "teamDivisionId": "<team-division-uuid>",
  "playerId": "<player-uuid>",
  "joinDate": "2026-01-15",
  "leaveDate": null,
  "isActive": true
}
```

The listing uses the standard pagination format:

```text
GET /api/player-history?page=1&limit=20&playerId=<uuid>&isActive=true
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm install -g mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
