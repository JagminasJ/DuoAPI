# Deploying to Northflank

## Workloads

Deploy the application as three workloads plus one managed database:

- `web` service: Next.js application
- `worker` service: queue processor
- `scheduler` job: periodic sync enqueuer
- managed PostgreSQL database

## Recommended rollout order

1. Create managed PostgreSQL.
2. Create a secret group for shared application secrets.
3. Add web service.
4. Add worker service.
5. Add scheduler job.

## Shared environment variables

- `AUTH_SECRET`
- `APP_URL`
- `APP_TIMEZONE=America/Chicago`
- `ALLOW_DEV_AUTH=false`
- `INTERNAL_EMAIL_DOMAINS`
- `DUO_SYNC_MODE=live`
- `DUO_PARENT_IKEY`
- `DUO_PARENT_SKEY`
- `DUO_PARENT_API_HOST`
- `DUO_ADMIN_IKEY`
- `DUO_ADMIN_SKEY`
- `DUO_ADMIN_API_HOST`
- `AUTH_MICROSOFT_ENTRA_ID_ID`
- `AUTH_MICROSOFT_ENTRA_ID_SECRET`
- `AUTH_MICROSOFT_ENTRA_ID_ISSUER`
- `DATABASE_URL`

## Secret management

Use Northflank secret groups. Link database connection details into the same secret group used by the services and scheduler.

## Web service

- Build command: `npm install && npm run prisma:generate && npm run build`
- Start command: `npm run start`
- Health check: `/login`

## Worker service

- Build command: `npm install && npm run prisma:generate`
- Start command: `npm run worker`

## Scheduler job

- Build command: `npm install && npm run prisma:generate`
- Run command: `npm run scheduler`
- Schedule: run hourly

The scheduler itself enqueues the daily sync exactly once per local `America/Chicago` day after 5:00 PM.

## First production deploy

1. Configure all secrets.
2. Set `DUO_SYNC_MODE=live`.
3. Ensure `ALLOW_DEV_AUTH=false`.
4. Run schema setup once with `npm run db:push`.
5. Seed only if you need a temporary internal bootstrap user before Entra is enabled.

## Notes

- Local development uses SQLite.
- Production should use managed PostgreSQL.
- Do not place live Duo credentials in repo files.
