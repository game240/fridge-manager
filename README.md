# 공용 냉장고 반출입 관리 체계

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

## GitHub Actions deployment

The `main` branch workflow verifies the project, uploads the source to the mini PC through Cloudflare Access SSH, and rebuilds the Docker Compose service. The mini PC keeps its local `.env` and `data/` directory during deployment.

Add these GitHub Actions secrets before enabling deployment.

```text
SSH_HOST
SSH_USER
SSH_PRIVATE_KEY
CF_ACCESS_CLIENT_ID
CF_ACCESS_CLIENT_SECRET
DEPLOY_PATH
```

Set `DEPLOY_PATH` to the real project path on the mini PC, for example `/home/cjh64866/projects/fridge-manager`.

The mini PC `.env` should contain the production port and origins.

```env
PORT=3100
ACCESS_CODE=replace-with-a-private-code
DATABASE_URL=file:/app/data/fridge.db
FRONTEND_ORIGINS=https://fridge.game24.dev,http://localhost:3100,http://localhost:5173
```

Configure the Cloudflare Tunnel on the mini PC to forward the subdomain to port `3100`.

```yaml
ingress:
  - hostname: fridge.game24.dev
    service: http://localhost:3100
  - service: http_status:404
```

The workflow does not upload `.env` or `data/`, so the access code and SQLite database remain on the mini PC.

Paste the complete contents of the deployment private key into `SSH_PRIVATE_KEY`, including the `BEGIN OPENSSH PRIVATE KEY` and `END OPENSSH PRIVATE KEY` lines. Keep the original line breaks. Do not paste the `.pub` file.

## Backup

Stop the service before copying `data/fridge.db` to a backup location. Restore by replacing that file while the service is stopped.

## Scope

The MVP uses a shared access code and named users. It does not provide individual authentication, image uploads, or external messenger delivery.

