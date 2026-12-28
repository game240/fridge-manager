# Environment Separation Plan

## Goal

Keep local development database settings separate from the Docker production database settings so that changing the production configuration cannot overwrite the local environment.

## Scope

- Add development and production environment templates.
- Load the environment file that matches `NODE_ENV` in the Nest application.
- Make Prisma development scripts use `.env.development`.
- Make the deployment workflow start Compose with `.env.production`.
- Document the one-time migration of the existing production `.env` file.

## Runtime paths

- Local development uses the repository-local SQLite database resolved by Prisma from `.env.development`.
- The production container uses `file:/app/data/fridge.db`.
- The host production directory remains mounted from `./data` to `/app/data`.

## Verification

- Run frontend and backend lint checks.
- Run TypeScript checks and the production build.
- Confirm the deployment workflow references `.env.production` and does not upload either environment file.
