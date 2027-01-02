# 공용 냉장고 반출입 관리 체계

A mobile-first PWA for a small trusted group to register and consume shared refrigerator items.

## Local development

1. Copy `.env.development.example` to `.env.development` and set `ACCESS_CODE`.
2. Copy `backend/.env.example` to `backend/.env` and set backend-only integrations such as `EXPIRY_LLM_API_KEY`.
3. Install dependencies with `pnpm install`.
   The local Nest and Prisma scripts load `.env.development` automatically, and Nest also loads `backend/.env`.
4. Generate Prisma Client with `pnpm --filter fridge-manager-backend prisma:generate`.
5. Create the SQLite schema with `DATABASE_URL="file:./data/fridge.db" pnpm --filter fridge-manager-backend prisma:migrate`.
6. Seed sample members and items with `pnpm --filter fridge-manager-backend prisma:seed`.
7. Start the API with `pnpm --filter fridge-manager-backend start:dev`.
8. Start the frontend in another terminal with `pnpm --filter fridge-manager-frontend dev`.

The API is served under `/api`. The frontend sends the shared code in the `x-access-code` header after entry verification.

### Optional expiry LLM parser

Browser OCR sends all recognized lines, scores, and text-box coordinates to `POST /api/ocr/expiry/parse` when at least one OCR line is available. The image stays in the browser. The LLM parser is disabled by default and falls back to the existing candidate picker when it is disabled, times out, or returns an invalid response.

The backend accepts an OpenAI-compatible chat-completions endpoint, including a vLLM server.

```env
EXPIRY_LLM_ENABLED=true
EXPIRY_LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
EXPIRY_LLM_MODEL=gemini-3.5-flash-lite
EXPIRY_LLM_API_KEY=
EXPIRY_LLM_TIMEOUT_MS=10000
```

Keep these values in `backend/.env`. Do not put the API key in a `VITE_*` variable.

If `prisma migrate dev` reports only `Error: Schema engine error` in a restricted container, create the SQLite schema with the system SQLite client:

```bash
pnpm exec prisma migrate diff --from-empty --to-schema-datamodel backend/prisma/schema.prisma --script > /tmp/fridge-schema.sql
sqlite3 backend/data/fridge.db < /tmp/fridge-schema.sql
pnpm --filter fridge-manager-backend prisma:seed
```

### Optional personal Web Push

Push is disabled by default. Generate a separate key pair once per environment with
`pnpm --filter fridge-manager-backend exec web-push generate-vapid-keys`. Keep both keys in
the server's `backend/.env` across restarts. Use a real contact address for the subject.

```env
WEB_PUSH_ENABLED=true
VAPID_SUBJECT=mailto:admin@example.com
VAPID_PUBLIC_KEY=<public key>
VAPID_PRIVATE_KEY=<private key>
```

Apply the migration with `pnpm --filter fridge-manager-backend exec dotenv -e ../.env.development -- prisma migrate deploy` for local development. Docker applies it on startup.
Run `pnpm build` and restart Nest. Test the built app served by Nest at `http://localhost:3000`
or use HTTPS on a phone. For development, run Vite on `http://localhost:5173` with
`VITE_API_BASE=http://localhost:3000/api` in `frontend/.env.development` and Nest on port 3000.
Vite registers its own service worker. Enable notifications separately on each port.
On iOS or iPadOS 16.4+, add the app to the Home Screen and launch it from there.

1. Enter with your own name. Open Settings from the dashboard and enable notifications on this device.
2. Send a test notification and lock the screen. The server waits five seconds before sending to this subscription alone. Restarting the server cancels pending tests.
3. Check OS notification permissions and lock screen previews if the message is hidden. Detail previews can include names and quantities.
4. Switch off or log out to disconnect this browser. Browser notification permission may remain granted.

Owners receive requests, consumption and disposal updates. Requesters receive decisions and cancellations.
The 11:00 Asia/Seoul summary skips empty categories and users with no pending approvals or expiry reminders.
Delivery is best effort. Use `WEB_PUSH_ENABLED=false` and restart to pause delivery.
The shared code and selected name assume a trusted group. Before rotating the access code or VAPID keys,
stop the server, back up SQLite, clear only the `PushSubscription` rows, and have members opt in again after restart.
Treat database backups as sensitive. Never expose private keys through client environment variables.

## Docker

Copy `.env.production.example` to `.env.production`, copy `backend/.env.example` to `backend/.env`, set `ACCESS_CODE` and the backend LLM values, then run `docker compose --env-file .env.production up --build`. SQLite is persisted in `./data/fridge.db` on the host and mounted at `/app/data` in the container.

## GitHub Actions deployment

The `main` branch workflow verifies the project, uploads the source to the mini PC through Cloudflare Access SSH, and rebuilds the Docker Compose service. The mini PC keeps its local `.env.production`, `backend/.env`, and `data/` directory during deployment.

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

The mini PC `.env.production` should contain the production port and origins. The mini PC `backend/.env` should contain the Gemini or other LLM provider settings.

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

The workflow does not upload `.env`, `.env.development`, `.env.production`, `backend/.env`, or `data/`, so access codes, LLM keys, and SQLite data remain on the mini PC.

When migrating an existing deployment, rename the remote `.env` to `.env.production` and set `DATABASE_URL=file:/app/data/fridge.db` before the next deployment.

Paste the complete contents of the deployment private key into `SSH_PRIVATE_KEY`, including the `BEGIN OPENSSH PRIVATE KEY` and `END OPENSSH PRIVATE KEY` lines. Keep the original line breaks. Do not paste the `.pub` file.

## Backup

Stop the service before copying `data/fridge.db` to a backup location. Restore by replacing that file while the service is stopped.

## Production SQLite persistence and editing

Production SQLite data must be stored in the host `data/` directory and mounted into the container at `/app/data`.

Use an absolute database URL in the production `.env.production` file.

```env
DATABASE_URL=file:/app/data/fridge.db
```

Avoid the relative value `file:./data/fridge.db` in production. A relative SQLite path can resolve under the application directory, such as `/app/backend/prisma/data/fridge.db`. That file is inside the container and can be lost when the container is rebuilt or recreated.

### Move an existing container database to persistent storage

Run these commands on the production host during a short maintenance window. Replace `<CONTAINER_ID>` with the running service container ID.

```bash
cd <DEPLOY_PATH>
mkdir -p data/backups
docker compose --env-file .env.production stop fridge-manager

docker cp <CONTAINER_ID>:/app/backend/prisma/data/fridge.db \
  "data/backups/fridge.db.before-switch.$(date +%Y%m%d-%H%M%S)"
docker cp <CONTAINER_ID>:/app/backend/prisma/data/fridge.db data/fridge.db

sqlite3 data/fridge.db 'PRAGMA integrity_check;'
```

The integrity check must return `ok`. Update the production `.env.production` to use `file:/app/data/fridge.db`, then recreate the service.

```bash
docker compose --env-file .env.production up -d --force-recreate
docker compose --env-file .env.production ps
curl --fail http://localhost:3100/api/health
```

Confirm that the running container uses the persistent mount.

```bash
CONTAINER_ID=$(docker compose --env-file .env.production ps -q fridge-manager)
docker inspect "$CONTAINER_ID" \
  --format '{{range .Mounts}}{{println .Source "->" .Destination}}{{end}}'
docker exec "$CONTAINER_ID" sh -lc \
  'echo "$DATABASE_URL"; ls -lh /app/data/fridge.db'
```

### Open the production database with Prisma Studio

Run Prisma Studio from the host with the host path.

```bash
cd <DEPLOY_PATH>
DATABASE_URL="file:<DEPLOY_PATH>/data/fridge.db" \
pnpm exec prisma studio --schema backend/prisma/schema.prisma
```

When running inside the Selkies container, the host home directory is mounted at `/host-home`.

```bash
cd /host-home/projects/fridge-manager
DATABASE_URL="file:/host-home/projects/fridge-manager/data/fridge.db" \
pnpm exec prisma studio --schema backend/prisma/schema.prisma
```

Prisma Studio writes changes to the database immediately. Direct edits to `quantity` or `status` do not create `FridgeItemHistory` records. Use the application API for consume and discard actions so the item update and history record remain consistent.

## Scope

The MVP uses a shared access code and named users. It does not provide individual authentication, image uploads, or external messenger delivery.
