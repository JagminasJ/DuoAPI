# Data Model

## Overview

The schema stores:

- account discovery data,
- current user/group status,
- immutable historical snapshots,
- background job state,
- remediation audit history,
- application auth data.

## Core Tables

### accounts

- `id`
- `duo_account_id`
- `name`
- `api_hostname`
- `is_master`
- `active`
- `last_discovered_at`
- timestamps

### groups

- `id`
- `account_id`
- `duo_group_id`
- `name`
- `status`
- timestamps

### users

- `id`
- `account_id`
- `duo_user_id`
- `username`
- `email`
- `realname`
- `raw_user_status`
- `effective_status`
- `status_source`
- `status_reason`
- `directory_sync_source`
- `last_seen_at`
- timestamps

### user_group_statuses

Stores the group memberships that influence effective status.

- `id`
- `user_id`
- `group_id`
- `group_status`
- timestamps

### sync_runs

- `id`
- `trigger_type` (`scheduled`, `manual`, `retry`)
- `status`
- `requested_by_app_user_id` nullable
- `started_at`
- `finished_at`
- `error_summary`
- timestamps

### sync_run_accounts

- `id`
- `sync_run_id`
- `account_id`
- `status`
- `total_users`
- `active_users`
- `bypass_users`
- `disabled_users`
- `group_bypass_users`
- `group_disabled_users`
- `error_summary`
- timestamps

### user_status_snapshots

Immutable status history.

- `id`
- `sync_run_id`
- `account_id`
- `user_id`
- `raw_user_status`
- `effective_status`
- `status_source`
- `status_reason`
- `captured_at`

### queue_jobs

- `id`
- `job_type`
- `status`
- `payload_json`
- `attempt_count`
- `run_after`
- `locked_at`
- `locked_by`
- `last_error`
- timestamps

### remediation_actions

- `id`
- `action_type`
- `status`
- `requested_by_app_user_id`
- `account_id`
- `target_user_id` nullable
- `target_group_id` nullable
- `queue_job_id` nullable
- `request_payload_json`
- `response_payload_json`
- `completed_at` nullable
- timestamps

### app_users

Used for local/dev auth and internal operator identity.

- `id`
- `email`
- `name`
- `password_hash` nullable
- `role`
- `active`
- timestamps

### app_sessions / auth adapter tables

Auth.js adapter tables as required by the chosen adapter implementation.

## Indexing

Important indexes:

- `accounts.duo_account_id`
- `groups(account_id, duo_group_id)`
- `users(account_id, duo_user_id)`
- `users(effective_status)`
- `users(username)`
- `sync_runs(status, created_at desc)`
- `queue_jobs(status, run_after, created_at)`
- `remediation_actions(created_at desc)`

## Derived Rules

- One current `users` row per Duo user per account.
- One snapshot row per user per sync run.
- Queue jobs are immutable in purpose but mutable in status.
- Remediation actions always point to either a user or a group target.

## Export Shape

The CSV export should include:

- account name
- username
- email
- real name
- raw status
- effective status
- status source
- status reason
- last seen
