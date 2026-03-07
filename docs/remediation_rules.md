# Remediation Rules

## Principles

- Remediation must be asynchronous.
- Every request must be audited.
- Disabled-user remediation defaults to Trash, not permanent deletion.
- The UI must distinguish between user-derived and group-derived states.

## Supported Release 1 Actions

### Remove user-level bypass

When:

- `effective_status = bypass`
- `status_source = user`

Action:

- set the user status back to `active`

Audit:

- requestor
- account
- user
- previous status
- new status
- Duo response summary

### Remove group-derived bypass

When:

- `effective_status = bypass`
- `status_source = group`

Action:

- identify the governing group or groups causing bypass
- change the governing group status away from bypass
- refresh affected users for that account

Audit:

- requestor
- account
- group
- impacted user count
- previous group status
- new group status

### Send disabled user to Trash

When:

- `effective_status = disabled`
- `status_source = user`

Action:

- send the user to Duo Trash

Audit:

- requestor
- account
- user
- reason shown in UI
- Duo response summary

### Remediate group-derived disabled

When:

- `effective_status = disabled`
- `status_source = group`

Action:

- identify the governing group or groups causing disabled status
- change the governing group status away from disabled
- refresh affected users for that account

Audit:

- requestor
- account
- group
- impacted user count
- previous group status
- new group status

## Destructive-Action Policy

- No hard-delete button in release 1.
- Any future hard-delete flow must be behind a feature flag and separate approval path.

## UI Rules

- Every remediation action requires a confirmation dialog.
- Confirmation must include account, target, and outcome summary.
- Group-based actions must explicitly say they affect multiple users.
- After success, the UI should refresh current-state data and surface the audit record.

## Failure Handling

- Duo API failures should not leave local state in a guessed state.
- The action should remain failed with raw response details captured for operators.
- The dashboard should show a retry path when safe.
