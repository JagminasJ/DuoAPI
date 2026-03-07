# Secrets Guide

## Never commit

- Duo integration keys
- Duo secret keys
- database URLs
- Auth.js secret
- Microsoft Entra client secret

## Required runtime secrets

### App

- `AUTH_SECRET`
- `APP_URL`
- `APP_TIMEZONE`
- `INTERNAL_EMAIL_DOMAINS`

### Duo

- `DUO_PARENT_IKEY`
- `DUO_PARENT_SKEY`
- `DUO_PARENT_API_HOST`

### Database

- `DATABASE_URL`

### Microsoft Entra

- `AUTH_MICROSOFT_ENTRA_ID_ID`
- `AUTH_MICROSOFT_ENTRA_ID_SECRET`
- `AUTH_MICROSOFT_ENTRA_ID_ISSUER`

## Safe defaults

- Local development should use `.env` copied from `.env.example`.
- Production should use Northflank secret groups only.
- `ALLOW_DEV_AUTH` must be `false` in production.
- `DUO_SYNC_MODE` should be `mock` locally and `live` in production.

## Credential hygiene

Because the original planning request included live-looking Duo credentials in plain text, rotate those credentials before using this application in any real environment.
