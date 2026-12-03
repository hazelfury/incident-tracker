# Changelog

All notable changes to this project. The format follows [Keep a Changelog](https://keepachangelog.com/),
and the project uses [semantic versioning](https://semver.org/).

## [1.0.0] - 2026-12

First release. Everything below was built over the twelve-week programme; the weekly notes are kept in
`docs/DEVELOPMENT_NOTES.md`.

### Added

- **Incident API** (Express): create, list, view, assign and change the status of incidents, with a validated lifecycle
  (`new`, `assigned`, `in_progress`, `on_hold`, `resolved`, `closed`, `cancelled`), reopening, and
  `resolved_at` / `closed_at` stamping. Multi-table changes run in one transaction.
- **Database layer** for SQLite (local and tests) and PostgreSQL, from one `schema.sql`: teams, users, categories,
  priorities with SLA targets, incidents, assignment history, status history.
- **Dashboard**: responsive single-page view with summary cards, status and priority filters, search, priority
  colour-coding, SLA column, detail dialog with assignment, status and escalation history, auto-refresh, light and
  dark mode, and a card layout for phones and tablets.
- **SLA tracking**: resolution and response SLAs per priority, at-risk and breached states, and an on-hold clock pause.
- **Automatic escalation**: open incidents are raised one priority level after a share of their target has passed,
  on a timer inside the server, with a dry-run mode, a CLI command and an API endpoint.
- **Audit logging**: an append-only `audit_log` of every incident action with before and after values, actor and
  request context, written in the same transaction as the change. Read through `GET /api/audit-logs` and
  `GET /api/incidents/:id/audit`.
- **Assignment rules**: only agents, managers and admins can assign or be assigned; assigning to the current assignee
  is a no-op; wrongly typed input returns 400.
- **Tests**: unit, integration, random-walk and acceptance tests for the lifecycle, SLA, escalation, audit and
  assignment workflows, with coverage thresholds on the domain layer and the incident service.
- **Documentation**: user guide (`docs/USER_GUIDE.md`), API reference (`docs/API.md`), UAT report, audit logging
  notes, cross-browser testing notes and a code review.
- **Release tooling**: `npm run release:check`, `npm run pack:release` (tarball plus SHA-256 checksum), and a GitHub
  Actions workflow that runs lint, format check and tests.

### Known limitations

- No authentication or authorization. The acting user is taken from the request body, so the audit trail can be
  forged, and every endpoint (including `POST /api/escalations/run` and the audit log) is open. Do not expose this
  service to an untrusted network until authentication is added.
- Request bodies are only partly type-validated outside the assignment endpoint.
- The PostgreSQL path is covered by SQLite tests only and has not been run against a real server.
- The dashboard is read-only; creating, assigning and updating incidents is done through the API.
- No notifications are sent on escalation or breach.
- The escalation job assumes a single server instance.
- Verified in Chrome device emulation only; Firefox, Safari and a physical phone are untested.

[1.0.0]: https://github.com/hazelfury/incident-tracker/releases/tag/v1.0.0
