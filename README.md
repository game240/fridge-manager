# Shared Fridge Manager

A mobile-first PWA for a small trusted group to register and consume shared refrigerator items.

## Local development

1. Copy `.env.example` to `.env` and set `ACCESS_CODE`.
2. Install dependencies with `pnpm install`.
   The Prisma scripts load the root `.env` automatically.
3. Generate Prisma Client with `pnpm --filter fridge-manager-backend prisma:generate`.
4. Create the SQLite schema with `DATABASE_URL="file:./data/fridge.db" pnpm --filter fridge-manager-backend prisma:migrate`.
5. Seed sample members and items with `pnpm --filter fridge-manager-backend prisma:seed`.
6. Start the API with `pnpm --filter fridge-manager-backend start:dev`.
7. Start the frontend in another terminal with `pnpm --filter fridge-manager-frontend dev`.

The API is served under `/api`. The frontend sends the shared code in the `x-access-code` header after entry verification.

If `prisma migrate dev` reports only `Error: Schema engine error` in a restricted container, create the SQLite schema with the system SQLite client:

```bash
pnpm exec prisma migrate diff --from-empty --to-schema-datamodel backend/prisma/schema.prisma --script > /tmp/fridge-schema.sql
sqlite3 backend/data/fridge.db < /tmp/fridge-schema.sql
pnpm --filter fridge-manager-backend prisma:seed
```

## Docker

Set `ACCESS_CODE` in the environment, then run `docker compose up --build`. SQLite is persisted in `./data/fridge.db`.

## Backup

Stop the service before copying `data/fridge.db` to a backup location. Restore by replacing that file while the service is stopped.

## Scope

The MVP uses a shared access code and named users. It does not provide individual authentication, image uploads, or external messenger delivery.

