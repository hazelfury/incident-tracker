# Incident Tracker

[![CI](https://github.com/hazelfury/incident-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/hazelfury/incident-tracker/actions/workflows/ci.yml)

A real-time incident tracking and service desk system. IT incidents are reported, prioritized, assigned, worked
through a validated lifecycle and resolved, with deadlines per priority, automatic escalation, a live dashboard and an
append-only audit trail.

**Version 1.0.0** · Node.js · Express · SQLite or PostgreSQL · Jest · plain HTML, CSS and JavaScript

## Features

- **Incident lifecycle**: `new`, `assigned`, `in_progress`, `on_hold`, `resolved`, `closed`, `cancelled`, with
  enforced transitions, reopening, and `resolved_at` / `closed_at` stamping.
- **Assignment workflow**: assign and hand over incidents with a full history; only staff can assign or be assigned.
- **SLA tracking**: response and resolution targets per priority, at-risk and breached states, clock paused while on hold.
- **Automatic escalation**: open incidents are raised one priority level after 75% of their target, with a dry run.
- **Audit log**: every action recorded with before and after values, actor and request context, in the same
  transaction as the change.
- **Dashboard**: summary cards, status and priority filters, search, SLA column, detail dialog, auto-refresh, light and
  dark mode, responsive down to phones.
- **Tested**: unit, integration, random-walk and acceptance tests, with coverage thresholds on the business rules.

> **Not production-ready without authentication.** There are no logins: every endpoint is open and the acting user is
> taken from the request body. See [Known limitations](#known-limitations).

## Quick start

You need Node.js 20.19 or newer.

```bash
git clone https://github.com/hazelfury/incident-tracker.git
cd incident-tracker
cp .env.example .env        # copy .env.example .env on Windows
npm install
npm run db:migrate          # create the tables (safe to re-run)
npm run db:seed             # priorities and categories (safe to re-run)
npm run db:demo             # optional: sample users and incidents
npm run dev                 # http://localhost:4000
```

Open http://localhost:4000 for the dashboard. Check the API with `GET http://localhost:4000/api/health`.

To create and update incidents you need user, category and priority ids: `node scripts/dev-data.js` prints them as
PowerShell variables. The [user guide](docs/USER_GUIDE.md) walks through reporting, assigning and resolving an incident.

## Documentation

| Document                                       | For                                                         |
| ---------------------------------------------- | ----------------------------------------------------------- |
| [User guide](docs/USER_GUIDE.md)               | Using the dashboard, working incidents, running the service |
| [API reference](docs/API.md)                   | Every endpoint, field, error and setting                    |
| [Release process](docs/RELEASE.md)             | Checking, packaging and publishing a release                |
| [Change log](CHANGELOG.md)                     | What is in each version                                     |
| [Audit logging](docs/AUDIT_LOGGING.md)         | How the audit log works and its limits                      |
| [UAT report](docs/UAT_ASSIGNMENT.md)           | Acceptance testing of the assignment workflow               |
| [Code review](docs/CODE_REVIEW.md)             | Review findings and decisions                               |
| [Development notes](docs/DEVELOPMENT_NOTES.md) | The week-by-week build notes                                |

## Commands

| Command                           | Does                                                                |
| --------------------------------- | ------------------------------------------------------------------- |
| `npm start`                       | Run the server                                                      |
| `npm run dev`                     | Run the server and restart on file changes                          |
| `npm test`                        | Run all tests                                                       |
| `npm run test:coverage`           | Run tests with coverage and the thresholds                          |
| `npm run lint`                    | ESLint                                                              |
| `npm run format` / `format:check` | Prettier, fix or check                                              |
| `npm run db:migrate`              | Apply `database/schema.sql`                                         |
| `npm run db:seed`                 | Load priorities (with SLA targets) and categories                   |
| `npm run db:demo`                 | Load sample users and incidents                                     |
| `npm run sla:escalate`            | Run one escalation cycle (`-- --dry-run` to preview)                |
| `npm run release:check`           | Lint, format check, tests with coverage, and a package dry run      |
| `npm run pack:release`            | Build `release/incident-tracker-backend-X.Y.Z.tgz` and its checksum |

## Configuration

Copy `.env.example` to `.env`. The common settings:

| Variable                       | Default              | Meaning                                             |
| ------------------------------ | -------------------- | --------------------------------------------------- |
| `PORT`                         | `4000`               | HTTP port                                           |
| `DB_CLIENT`                    | `sqlite`             | `sqlite` or `postgres`                              |
| `SQLITE_FILE`                  | `./data/dev.sqlite3` | SQLite database file                                |
| `DATABASE_URL`                 |                      | Required for PostgreSQL                             |
| `CORS_ORIGIN`                  | `*`                  | Allowed origin; set it explicitly in production     |
| `ESCALATION_ENABLED`           | `true`               | Run the automatic escalation job                    |
| `ESCALATION_THRESHOLD_PERCENT` | `75`                 | Share of the target before an incident is escalated |

The full list is in the [API reference](docs/API.md#configuration).

## Project structure

```text
database/schema.sql          the schema, identical on SQLite and PostgreSQL
scripts/                     migrate, seed, demo data, escalation, release packaging
src/
  app.js                     Express app factory and middleware pipeline
  server.js                  entry point, escalation timer, graceful shutdown
  config/                    environment settings, database access (SQLite / PostgreSQL)
  domain/                    pure business rules: lifecycle, SLA, escalation, assignment, audit
  services/                  incident, SLA, escalation, audit and lookup logic
  controllers/, routes/      the HTTP layer
  middleware/                request context, logging, errors, async handling
  jobs/                      the escalation timer
  utils/                     clock, errors, SQL helpers, request context
public/                      the dashboard (index.html, css/, js/)
tests/                       unit, integration, random-walk and acceptance tests
docs/                        user guide, API reference, release process, reports
.github/workflows/ci.yml     lint, format check and tests on every push
```

Business rules live in `src/domain/` with no database or clock, so they are tested directly and the tests agree with
an independent specification in `tests/helpers/lifecycleSpec.js`.

## Testing

```bash
npm test                    # everything
npm run test:coverage       # with coverage thresholds on src/domain/ and incidentService.js
npx jest tests/uat          # the acceptance tests
```

Tests use an in-memory SQLite database and need no other services.

## Releasing

`npm run release:check`, then `npm run pack:release`, then verify, tag and publish. The steps are in
[docs/RELEASE.md](docs/RELEASE.md).

## Known limitations

- **No authentication or authorization.** The acting user comes from the request body, so the audit trail can be
  forged, and every endpoint is open, including `POST /api/escalations/run` and the audit log.
- Request bodies are fully type-checked only on the assignment endpoint.
- The PostgreSQL path is tested through SQLite only and has not been run against a real server.
- The dashboard is read-only, and there is no user-management endpoint.
- No notifications on escalation or breach.
- The escalation job assumes a single server instance.
- Verified in Chrome device emulation; Firefox, Safari and a physical phone are not yet tested.

## Licence

All rights reserved (`UNLICENSED`) until a licence is chosen; see [docs/RELEASE.md](docs/RELEASE.md).
