# Product Specification

## Overview

Build an internal-only web application for managing Duo user status across a parent account and all child accounts. The application runs on Northflank, syncs account data daily, supports manual syncs, and gives operators focused workflows for bypass and disabled-user remediation.

## Goals

- Discover the master account and all Duo child accounts.
- Sync user and group status daily at 5:00 PM in `America/Chicago`.
- Allow operators to trigger a manual sync from the dashboard.
- Surface a clear cross-account view of bypass and disabled users.
- Allow remediation for user-derived and group-derived bypass/disabled states.
- Send disabled users to Duo Trash before any permanent deletion path.
- Export filtered exception lists as CSV.
- Support first-release authentication with local development credentials and a production-ready Microsoft Entra scaffold.

## Non-Goals

- Client-facing access or multi-tenant self-service.
- Permanent hard-delete actions in v1 UI.
- Notifications, approvals, or ticketing integrations.
- Arbitrary policy management outside the statuses required for remediation.

## Users

- Internal operators who monitor user state and remediate exceptions.
- Internal administrators who can manage application configuration and higher-risk actions.

## Core Features

### Sync

- Scheduled sync at 5:00 PM Central time.
- Manual sync button from the dashboard.
- Per-account sync status and run history.
- Partial-failure tolerance so one failing subaccount does not block the whole sync run.

### Views

- Overview dashboard with totals and attention-needed cards.
- Account page with the parent account plus one section per child account.
- Global exceptions page with all bypass and disabled users across all accounts.
- Sync runs page with status, timing, and per-account metrics.
- Audit page for remediation history.

### Remediation

- Remove user-level bypass.
- Remove group-derived bypass by correcting the governing group status.
- Send disabled users to Trash.
- Remediate group-derived disabled state by correcting the governing group status.
- Log every remediation request and result.

### Export

- CSV export on the exceptions page.
- Export respects all active filters and sorting rules.

## Authentication

### Release 1

- Development/local credentials authentication enabled.
- Internal-only access enforced by roles and allowlist configuration.
- Microsoft Entra provider configured as far as possible but not required for launch.

### Future

- Entra becomes the primary production sign-in method.
- Local credentials disabled in production.

## Functional Requirements

1. Discover Duo child accounts using the parent account's Accounts API integration.
2. Query users, groups, and governing status data from Duo Admin APIs.
3. Compute `effective_status` from direct user status plus group overrides.
4. Preserve immutable historical snapshots for reporting and audit.
5. Provide filtered, paginated server-side tables.
6. Ensure manual sync and remediation actions execute asynchronously.
7. Store all secrets outside the repository.

## Success Criteria

- Operators can identify every bypass and disabled user across all Duo accounts.
- Operators can remediate the required statuses from the application.
- Syncs are reliable, auditable, and timezone-safe.
- The application is deployable to Northflank with documented setup.
