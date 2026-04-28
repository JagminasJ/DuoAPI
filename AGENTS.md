# AGENTS.md

## Cursor Cloud specific instructions

This repository (`DuoAPI`) is a Next.js + Prisma application for monitoring and remediating Duo user status across a master account and child accounts.

## Local setup

- Install dependencies: `npm install`
- Copy env file: `cp .env.example .env`
- Generate Prisma client: `npm run prisma:generate`
- Push local schema: `npm run db:push`
- Seed local data: `npm run db:seed`
- Bootstrap only the admin account: `npm run db:bootstrap-admin`

## Local development

- Start the web app: `npm run dev`
- Start the worker loop in a second terminal: `npm run worker`
- Trigger the scheduler once manually: `npm run scheduler`

Default local configuration uses `DUO_SYNC_MODE="mock"` with a seeded local admin user:

- email: `admin@example.com`
- password: `password123`

Production-style environments can create the internal bootstrap admin with:

- `BOOTSTRAP_ADMIN_EMAIL`
- `BOOTSTRAP_ADMIN_PASSWORD`
- `BOOTSTRAP_ADMIN_NAME`

## Quality checks

- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Unit tests: `npm run test`
- E2E tests: `npm run test:e2e`
- Production build: `npm run build`

## Database

- Local and production environments use PostgreSQL via `DATABASE_URL`.
- Northflank deployment should use the managed PostgreSQL addon credentials and provide `DATABASE_URL` via runtime environment or project secrets.

## Auth

- Local/dev auth is controlled by `ALLOW_DEV_AUTH`.
- Microsoft Entra env vars are scaffolded but optional until tenant-side setup is ready.
- Production must not enable `ALLOW_DEV_AUTH`.

## Duo credentials

- `DUO_PARENT_*` is the parent Accounts API credential set used for child account discovery and child-account admin calls.
- `DUO_ADMIN_*` is the parent Admin API credential set used for master account admin reads/writes.

## Graphify project orientation

- Use `graphify-out/GRAPH_REPORT.md` before broad architecture, dependency, data-flow, or cross-module exploration.
- Prefer `graphify query`, `graphify path`, and `graphify explain` when `graphify-out/graph.json` exists.
- After code changes, run `graphify update .` when feasible so the project-local graph stays current.
- Do not include secrets, local env files, generated dependency directories, or parent project-container contents in Graphify runs.
