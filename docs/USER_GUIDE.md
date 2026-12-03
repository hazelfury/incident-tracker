# User guide

For the people who report, work and manage IT incidents, and for whoever installs and runs the service. For the
request and response details behind each action, see the [API reference](API.md).

## Contents

1. [What this is](#1-what-this-is)
2. [Who does what](#2-who-does-what)
3. [Install and start](#3-install-and-start)
4. [The dashboard](#4-the-dashboard)
5. [Working with incidents](#5-working-with-incidents)
6. [Statuses and the lifecycle](#6-statuses-and-the-lifecycle)
7. [Deadlines (SLA) and automatic escalation](#7-deadlines-sla-and-automatic-escalation)
8. [The audit trail](#8-the-audit-trail)
9. [Running and maintaining the service](#9-running-and-maintaining-the-service)
10. [Troubleshooting](#10-troubleshooting)
11. [Limits to know about](#11-limits-to-know-about)

## 1. What this is

A service desk for IT incidents. An incident is reported, given a priority, picked up by someone, worked through to
resolution, and closed. Each priority has deadlines, the dashboard shows what needs attention, urgent incidents that
sit too long are raised automatically, and every change is recorded.

It has two parts:

- an **API** (Node.js and Express) where incidents are created, assigned and updated, and
- a **dashboard** in the browser that shows all incidents. The dashboard is read-only: you look at incidents there and
  make changes through the API (section 5).

## 2. Who does what

| Role      | What they do                                                    |
| --------- | --------------------------------------------------------------- |
| Requester | Reports incidents. Cannot be assigned an incident or assign one |
| Agent     | Picks up and works incidents                                    |
| Manager   | Assigns and reassigns incidents, hands work over                |
| Admin     | Same as a manager, and runs the service                         |

The service enforces one rule from these roles: **only an agent, manager or admin can be assigned an incident or assign
one.** There are no logins yet, so it does not check who is really making a request (see section 11).

## 3. Install and start

You need Node.js 20.19 or newer.

### From the release package

```powershell
mkdir incident-tracker; cd incident-tracker
tar -xzf ..\incident-tracker-backend-1.0.0.tgz --strip-components=1
copy .env.example .env
npm install --omit=dev
npm run db:migrate
npm run db:seed
npm start
```

### From the repository

```powershell
git clone https://github.com/hazelfury/incident-tracker.git
cd incident-tracker
copy .env.example .env      # cp on macOS or Linux
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

`db:migrate` creates the tables and is safe to run again. `db:seed` adds the four priorities and the default categories
and is safe to run again. Then open **http://localhost:4000**.

### Add sample people and incidents

```powershell
npm run db:demo
```

This adds sample users (requesters and agents) and about twenty sample incidents in every status, so the dashboard has
something to show. To get the ids you need for the API, run `node scripts/dev-data.js`: it prints PowerShell lines like
`$reporter = "…"` for you to paste.

There is no user-management screen or endpoint yet. People exist because `db:demo` or `dev-data.js` created them, or
because you add rows to the `users` table yourself.

## 4. The dashboard

Open http://localhost:4000. It follows your system's light or dark setting and works on phones, tablets and desktops
(below 900px wide the table becomes one card per incident).

### Summary cards

| Card               | Counts                                                            |
| ------------------ | ----------------------------------------------------------------- |
| Open incidents     | Everything not yet resolved, closed or cancelled                  |
| Critical (P1) open | Open incidents at the highest priority. Turns red when above zero |
| SLA breached       | Open incidents past their deadline. Turns red when above zero     |
| Unassigned         | Open incidents nobody has been assigned                           |

### Finding incidents

- **Status chips** filter by status. Each shows how many incidents it would give you, taking the other filters into account.
- **Priority** limits the list to one priority.
- **Search** matches the title, assignee, category, reporter and priority.
- **Clear filters** resets everything.
- The line above the list says how many incidents are shown.

Open incidents come first, ordered by priority and then by deadline; finished incidents come last.

### Reading a row

| Column   | What it shows                                                                                                         |
| -------- | --------------------------------------------------------------------------------------------------------------------- |
| Priority | Coloured badge (P1 red, P2 orange, P3 amber, P4 green). "↑ from P3" means it was escalated and shows where it started |
| Incident | Title (click it for details) and category                                                                             |
| Status   | Outlined badge                                                                                                        |
| Assignee | Who has it, or "Unassigned"                                                                                           |
| SLA      | Time left or overdue, see below                                                                                       |
| Created  | When it was reported                                                                                                  |

SLA column:

| Text                             | Meaning                                           |
| -------------------------------- | ------------------------------------------------- |
| Due in 2h 59m                    | Open and within its deadline (amber when close)   |
| Breached by 6h                   | Open and past its deadline (red)                  |
| Paused (on hold)                 | On hold, so the clock is stopped                  |
| Breached · on hold               | Already past its deadline when it was put on hold |
| Resolved on time / Resolved late | Finished incident, judged against its deadline    |
| —                                | Cancelled, or no deadline                         |

### Incident details

Click an incident title. The dialog shows the priority and status, the description, and:

- reporter, assignee, category, team, created, resolved and closed times,
- **Resolution due** and **Resolution SLA**, and **Response SLA** ("Responded on time", "Respond within 30m",
  "No response yet, target missed"), plus **Time on hold** if any,
- **Assignment history**: who had it, who assigned them, when, and why,
- **Status history**: every change with who made it and any note,
- **Escalation history**: every automatic or manual priority raise and the reason.

Press Esc or click outside the dialog to close it.

### Refreshing

The list refreshes by itself every 30 seconds (untick **Auto-refresh** to stop it) and when you return to the tab. The
**Refresh** button reloads immediately. "Updated 10:42:05" shows when it last loaded.

## 5. Working with incidents

Changes go through the API. The examples use PowerShell; the same requests work from any HTTP tool. First get your
ids with `node scripts/dev-data.js` and paste the lines it prints, then:

```powershell
$u = "http://localhost:4000/api/incidents"
$j = "application/json"
```

### Report an incident

```powershell
$inc = Invoke-RestMethod -Method Post -Uri $u -ContentType $j -Body (@{
  title = "Printer on 3rd floor offline"; description = "Shows error E-14"
  reporterId = $reporter; categoryId = $category; priorityId = $priority } | ConvertTo-Json)
$id = $inc.id
```

The incident starts as **New** with a deadline set from its priority. It appears on the dashboard as Unassigned.

### Assign it

```powershell
Invoke-RestMethod -Method Patch -Uri "$u/$id/assignment" -ContentType $j -Body (@{
  assignedTo = $agent; assignedBy = $agent; reason = "self-claim" } | ConvertTo-Json)
```

A new incident becomes **Assigned**. Assigning an incident that already has someone hands it over: the first
assignment is closed and a new one opened. Things to know:

- The assignee and the person assigning must be an agent, manager or admin.
- Assigning to the person who already has it does nothing, so pressing it twice is harmless.
- Closed and cancelled incidents cannot be assigned. Reopen a closed incident first.

### Move it through its statuses

```powershell
Invoke-RestMethod -Method Patch -Uri "$u/$id/status" -ContentType $j -Body (@{
  status = "in_progress"; changedBy = $agent; note = "Investigating" } | ConvertTo-Json)
```

Use `on_hold` when waiting on someone else, `resolved` when fixed, `closed` once the requester confirms. If it comes
back, move a resolved or closed incident to `in_progress` (a **reopen**). If you try a move that is not allowed, the
reply says which moves are.

### Look at one incident, or the list

```powershell
Invoke-RestMethod "$u/$id" | ConvertTo-Json -Depth 8            # one incident with its history
Invoke-RestMethod "$u?status=new,assigned" | ConvertTo-Json      # filtered list
```

## 6. Statuses and the lifecycle

| Status        | Meaning                                   | Deadline clock |
| ------------- | ----------------------------------------- | -------------- |
| `new`         | Reported, nobody has it                   | Running        |
| `assigned`    | Someone has it, work has not started      | Running        |
| `in_progress` | Being worked on                           | Running        |
| `on_hold`     | Waiting on something outside the team     | **Paused**     |
| `resolved`    | Fixed, waiting for confirmation           | Stopped        |
| `closed`      | Confirmed and finished                    | Stopped        |
| `cancelled`   | Reported by mistake or a duplicate. Final | Not applicable |

```text
new -> assigned -> in_progress -> resolved -> closed
                      |  ^           |          |
                      v  |           +----------+--> back to in_progress (reopen)
                    on_hold
```

- An incident cannot get past `new` without being assigned. **Assigning is the only way to reach `assigned`.**
- `cancelled` can be chosen from `new`, `assigned` or `in_progress`, and nothing leaves it.
- Reopening clears the resolved and closed times, and the deadline clock keeps counting.

## 7. Deadlines (SLA) and automatic escalation

Every priority has two targets:

| Priority      | Pick up within (response) | Resolve within (resolution) |
| ------------- | ------------------------- | --------------------------- |
| P1 - Critical | 15 minutes                | 4 hours                     |
| P2 - High     | 30 minutes                | 8 hours                     |
| P3 - Medium   | 2 hours                   | 1 day                       |
| P4 - Low      | 8 hours                   | 3 days                      |

- **Response** is the time until the first assignment. Later handovers do not change it.
- **Resolution** is counted against the deadline set when the incident was created. Time spent **on hold does not
  count**: the clock stops and the deadline moves out by the same amount.
- An open incident is **at risk** once 80% of its time is used, and **breached** once the time is up. A finished
  incident is "on time" or "late".

### Automatic escalation

Every minute the service looks at open incidents. One that has spent **75% of its priority's resolution target at that
priority** without being resolved is raised **one** priority level:

| From          | Escalates after | To              |
| ------------- | --------------- | --------------- |
| P4 - Low      | 2 days 6 hours  | P3              |
| P3 - Medium   | 18 hours        | P2              |
| P2 - High     | 6 hours         | P1              |
| P1 - Critical | never           | already highest |

- The time is counted from the last priority change, so an incident climbs one level at a time, not all at once.
- Incidents on hold, resolved, closed or cancelled are never escalated.
- Escalation does **not** move the deadline, so being raised never causes a breach by itself.
- Each escalation appears in the incident's escalation history and in the audit trail.

## 8. The audit trail

Every action that changes an incident is recorded and cannot be edited or deleted through the service: who did it, what
changed (before and after), when, and where the request came from.

```powershell
Invoke-RestMethod "$u/$id/audit" | ConvertTo-Json -Depth 8
Invoke-RestMethod "http://localhost:4000/api/audit-logs?action=incident.reopened&limit=20" | ConvertTo-Json -Depth 8
```

The first shows one incident's trail from the start. The second searches across all incidents (filters: actor, action,
incident, date range). Actions that were refused, and reading, are not recorded. The dashboard does not show the audit
trail; use the API. Filters and fields are listed in the [API reference](API.md#audit-log).

## 9. Running and maintaining the service

### Settings

Settings live in the `.env` file (see [API reference, Configuration](API.md#configuration)). The ones you are most likely
to change:

| Setting                        | Use                                                             |
| ------------------------------ | --------------------------------------------------------------- |
| `PORT`                         | The port the service listens on                                 |
| `DB_CLIENT`, `DATABASE_URL`    | Use PostgreSQL instead of SQLite (see the limits in section 11) |
| `ESCALATION_ENABLED=false`     | Turn off automatic escalation                                   |
| `ESCALATION_THRESHOLD_PERCENT` | How much of the target passes before an incident is raised      |
| `CORS_ORIGIN`                  | Which website may call the API. Set it explicitly in production |

Restart the service after changing `.env`.

### Escalation by hand

```powershell
npm run sla:escalate -- --dry-run     # show what would be raised, change nothing
npm run sla:escalate                  # do it now
```

### Backups

With SQLite, all data is the file named by `SQLITE_FILE` (default `data/dev.sqlite3`). Stop the service and copy that
file. To restore, stop the service and put the file back.

### Upgrading

Stop the service, back up the database, install the new release over the old one, run `npm install --omit=dev` and
`npm run db:migrate` (it only adds what is missing), and start again. Check the change log in `CHANGELOG.md` first.

### Checking it is alive

`GET http://localhost:4000/api/health` returns `"status": "ok"` and whether the database connected.

## 10. Troubleshooting

| Symptom                                                                                    | Likely cause and fix                                                                                                         |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| "Unable to connect to the remote server" from PowerShell                                   | The service is not running. Start it with `npm start` (or `npm run dev`) and keep that window open                           |
| Dashboard says "Couldn't load incidents"                                                   | Same: the service stopped. Start it and press **Try again**                                                                  |
| Dashboard shows "No incidents yet"                                                         | Nothing has been reported. Create one (section 5) or run `npm run db:demo`                                                   |
| Reporting an incident returns "title, reporterId, categoryId, and priorityId are required" | An id variable is empty. Re-run `node scripts/dev-data.js` and paste its lines into the **same** PowerShell window           |
| "Unknown priorityId" (or category, reporter…)                                              | That id is not in this database. Run `npm run db:seed`, and use ids from this database                                       |
| 409 "Cannot move incident from … to …"                                                     | That status move is not allowed. The message lists the allowed ones (section 6)                                              |
| 409 "Cannot assign an incident with status …"                                              | Closed and cancelled incidents cannot be assigned                                                                            |
| 400 "assignedTo must be an agent, manager or admin…"                                       | Requesters cannot be assigned incidents or assign them                                                                       |
| "Route not found: PATCH /api/incidents//status"                                            | The incident id variable is empty. Check `$id` before sending                                                                |
| Port already in use                                                                        | Another copy is running, or change `PORT` in `.env`                                                                          |
| "DATABASE_URL is required when DB_CLIENT=postgres"                                         | Set `DATABASE_URL` or use `DB_CLIENT=sqlite`                                                                                 |
| Page looks unstyled in Safari on plain http                                                | Make sure you are on the current release; it disables the setting that forced https                                          |
| Sample data looks too old or new                                                           | Demo timestamps are relative to when you ran `db:demo`. Delete `data/dev.sqlite3`, then migrate, seed and run the demo again |

## 11. Limits to know about

- **No logins or permissions.** Anyone who can reach the service can do anything, including run escalation and read the
  audit trail, and the person named as acting (`assignedBy`, `changedBy`, `reporterId`) is whatever the request says,
  so the audit trail can be forged. Run it on a trusted network only.
- The dashboard is read-only, and there is no user-management screen.
- Request bodies are fully checked on the assignment endpoint and only partly elsewhere.
- PostgreSQL support is written but has been tested only with SQLite.
- No notifications are sent when an incident escalates or breaches.
- Run one copy of the service at a time; the escalation timer assumes it.
- Tested in Chrome's device emulation; Firefox, Safari and a physical phone are not yet verified.
