# Architecture

## System Summary

The application is a single TypeScript monorepo deployed to Northflank as three workloads backed by PostgreSQL:

- `web`: Next.js application for UI, auth, and authenticated APIs.
- `worker`: background processor for sync and remediation jobs.
- `scheduler`: lightweight scheduled job that enqueues a daily sync.

## Rationale

- Northflank supports scheduled jobs, manual triggers, retries, logs, and secret injection, making a split web/worker/scheduler design operationally clean.
- Duo child accounts can be managed from a parent Accounts API integration with `account_id`, so the sync engine can discover and query all subaccounts from one parent-level integration.
- Duo group status may override user status, so the sync engine must compute effective status instead of trusting the user record alone.

## High-Level Flow

1. `scheduler` runs hourly.
2. It checks whether a daily sync for the local `America/Chicago` date has already been enqueued.
3. At or after 5:00 PM local time, it enqueues one `daily_sync` job.
4. `worker` claims queued jobs from PostgreSQL.
5. For each sync run, the worker:
   - discovers accounts,
   - queries users, groups, and group memberships,
   - computes `effective_status`,
   - stores current state plus snapshots,
   - records sync metrics and errors.
6. `web` reads database state for dashboards and enqueues manual sync/remediation actions.
7. `worker` executes remediation jobs and writes audit trails.

## Components

### Web

- Next.js App Router
- Auth.js for sessions and providers
- API routes / server actions for:
  - manual sync enqueue,
  - remediation requests,
  - CSV export,
  - dashboard reads where needed

### Worker

- Postgres-backed queue consumer
- Duo Accounts API client
- Duo Admin API client
- Sync engine
- Remediation engine

### Scheduler

- Runs frequently enough to avoid timezone drift
- Enqueues exactly one daily sync per local day

## Data Strategy

Use PostgreSQL as both:

- the system of record for current application state, and
- the queue store for background work.

Keep:

- current account/group/user state,
- immutable sync snapshots,
- sync run metadata,
- remediation audit history.

## Effective Status Model

Each user record must capture:

- `raw_user_status`
- `effective_status`
- `status_source`
- `status_reason`

Precedence:

1. disabled from group
2. bypass from group
3. direct user status

If multiple groups conflict, disabled wins over bypass.

## Security

- Secrets only via Northflank secret groups.
- No live credentials committed to git.
- No bypass codes stored.
- Production must fail closed if local dev auth is enabled.
- All remediation actions require authentication, authorization, and audit logging.

## Northflank Deployment Model

- `web` and `worker` inherit database and application secrets from secret groups.
- `scheduler` inherits the same queue and Duo secrets it needs to enqueue jobs safely.
- Managed Postgres connection details are linked into secret groups and aliased to app env names.

## Observability

- Sync run table with status, duration, account counts, and error summaries.
- Remediation action history with requestor, payload summary, and result.
- Structured app logs for background jobs and failures.

## Open Risks

- Group remediation details may vary based on how governing groups are modeled in Duo responses.
- Directory-synced users may impose remediation constraints that require operator-facing warnings.
- Entra can be scaffolded now, but tenant-side configuration is still a dependency for activation.
