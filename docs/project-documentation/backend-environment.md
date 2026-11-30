# Campus Backend Environment

## Status

DOCUMENTED: the generated backend package manifest is `niliq/backend/package.json`.

## Package evidence

- Strapi package: `@strapi/strapi` version `5.64.0` ([backend/package.json line 21](/C:/Users/langson/Desktop/Projects/niliq/backend/package.json:21)).
- Database driver: `mysql2` version `3.20.0` ([backend/package.json line 22](/C:/Users/langson/Desktop/Projects/niliq/backend/package.json:22)).
- Node.js range: `>=22.0.0 <=26.x.x` ([backend/package.json line 35](/C:/Users/langson/Desktop/Projects/niliq/backend/package.json:35)).
- npm range: `>=6.0.0` ([backend/package.json line 36](/C:/Users/langson/Desktop/Projects/niliq/backend/package.json:36)).
- Scripts: `build`, `console`, `deploy`, `dev`, `develop`, `start`, `strapi`, `upgrade`, and `upgrade:dry` ([backend/package.json lines 6-16](/C:/Users/langson/Desktop/Projects/niliq/backend/package.json:6)).

The package scripts include `dev`/`develop`, but project machine safety prohibits running Strapi in dev mode.

## Environment variable names

Names found in `backend/.env.example` and `backend/.env` are recorded in [backend-env-names.txt](../evidence/G1/backend-env-names.txt). Values were not read or copied.

The 16 names are:

`ADMIN_JWT_SECRET`, `API_TOKEN_SALT`, `APP_KEYS`, `DATABASE_CLIENT`, `DATABASE_FILENAME`, `DATABASE_HOST`, `DATABASE_NAME`, `DATABASE_PASSWORD`, `DATABASE_PORT`, `DATABASE_SSL`, `DATABASE_USERNAME`, `ENCRYPTION_KEY`, `HOST`, `JWT_SECRET`, `PORT`, `TRANSFER_TOKEN_SALT`.

## DEC-011

Confirmed: the backend uses Strapi major version 5. The exact installed Strapi package version is `5.64.0`.
