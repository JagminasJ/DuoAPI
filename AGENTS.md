# AGENTS.md

## Cursor Cloud specific instructions

This repository (`DuoAPI`) is a Next.js + Prisma application for monitoring and remediating Duo user status across a master account and child accounts.

## Local setup

- Install dependencies: `npm install`
- Copy env file: `cp .env.example .env`
- Generate Prisma client: `npm run prisma:generate`
- Push local schema: `npm run db:push`
- Seed local data: `npm run db:seed`

## Local development

- Start the web app: `npm run dev`
- Start the worker loop in a second terminal: `npm run worker`
- Trigger the scheduler once manually: `npm run scheduler`

Default local configuration uses `DUO_SYNC_MODE="mock"` with a seeded local admin user:

- email: `admin@example.com`
- password: `password123`

## Quality checks

- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Unit tests: `npm run test`
- E2E tests: `npm run test:e2e`
- Production build: `npm run build`

## Database

- Local development uses SQLite via `DATABASE_URL="file:./prisma/dev.db"`.
- Northflank deployment should use managed PostgreSQL and provide the production `DATABASE_URL` via secrets.

## Auth

- Local/dev auth is controlled by `ALLOW_DEV_AUTH`.
- Microsoft Entra env vars are scaffolded but optional until tenant-side setup is ready.
- Production must not enable `ALLOW_DEV_AUTH`.
