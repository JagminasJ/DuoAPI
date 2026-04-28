# Duo Operations Dashboard

Internal dashboard for monitoring and remediating Duo user status across a master tenant and child accounts.

This application uses PostgreSQL via `DATABASE_URL` for both local and deployed environments.

The Users & Groups page shows the configured parent account groups and each synced subaccount with expandable user lists and Excel-compatible exports.

## Quick start

1. `cp .env.example .env`
2. `npm install`
3. `npm run prisma:generate`
4. `npm run db:push`
5. `npm run db:seed`
6. `npm run dev`

Start the worker in a second terminal:

- `npm run worker`

Default local login:

- email: `admin@example.com`
- password: `password123`

## Commands

- `npm run dev`
- `npm run worker`
- `npm run scheduler`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`

## Documentation

- `docs/product_spec.md`
- `docs/architecture.md`
- `docs/data_model.md`
- `docs/remediation_rules.md`
- `docs/deploy_northflank.md`
- `docs/operations.md`
- `docs/secrets.md`
