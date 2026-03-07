# Operations Guide

## Daily sync behavior

- Scheduler runs hourly.
- Once local time in `America/Chicago` reaches 5:00 PM, the scheduler enqueues one daily sync if one has not already been queued for that local day.

## Manual sync

- Use the **Sync now** button from the overview page.
- This enqueues a background job rather than running the sync inside the browser request.

## Worker expectations

- Worker should run continuously in production.
- Failed jobs are recorded with error messages in the queue table and reflected in sync/remediation history.

## Remediation behavior

- User bypass remediation sets the user back to active.
- Group bypass remediation clears bypass on the governing group.
- Disabled users are sent to Duo Trash.
- Group-derived disabled state is remediated at the group level.

## Audit

Every remediation action stores:

- action type
- requester id
- account
- user or group target
- status
- request payload
- response payload

## Local demo mode

- `DUO_SYNC_MODE=mock` uses built-in mock Duo data.
- Seeded credentials:
  - `admin@example.com`
  - `password123`

## Recovery steps

### If sync fails

1. Check the latest sync run on the Sync Runs page.
2. Review the queue record error.
3. Confirm Duo credentials and host configuration.
4. Re-run using the manual sync button after fixing config.

### If remediation fails

1. Check the Audit page for the failed entry.
2. Review the stored response payload.
3. Confirm the target user/group still exists and is valid in Duo.

## Recommended future hardening

- replace `db push` with reviewed migrations,
- add retry/backoff for failed queue jobs,
- add alerting for repeated sync failures,
- enable Microsoft Entra and disable dev auth in production.
