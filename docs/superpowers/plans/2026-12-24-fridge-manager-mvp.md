# Fridge Manager MVP Implementation Plan

## Goal

Build a mobile-first PWA for a small trusted group to register, find, consume, discard, and review shared refrigerator items. The first release will use a shared access code, named users, NestJS with Prisma and SQLite, and a single Docker Compose deployment.

## Current repository state

- `structure.md` contains the product design, data model, API contract, and phase checklist.
- `AGENTS.md` defines the frontend component boundaries, styling rules, verification requirements, and commit convention.
- No application source, package manifests, Prisma schema, tests, or deployment files exist yet.
- The working directory is not currently recognized as a Git repository. Git operations are therefore outside this plan until repository metadata is available.

## Implementation sequence

### 1. Establish the project layout

Create a workspace with separate `backend/` and `frontend/` applications, plus shared root configuration files.

Expected initial files include:

- `backend/package.json`, NestJS configuration, `src/`, `test/`
- `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, and `backend/data/.gitkeep`
- `frontend/package.json`, Vite configuration, `src/`, and PWA assets
- Root `.env.example`, `.gitignore`, `Dockerfile`, `docker-compose.yml`, and `README.md`

Keep domain-specific frontend components below `frontend/src/components/pages/`. Place reusable domain-agnostic UI in `atoms/`, `molecules/`, `organisms/`, and `templates/` only when reuse is demonstrated.

### 2. Implement the backend foundation

1. Initialize the NestJS application with TypeScript, ConfigModule, ScheduleModule, Prisma, validation, and static-file support.
2. Configure `main.ts` with `/api`, CORS, and a global `ValidationPipe` using `whitelist` and `transform`.
3. Add `PrismaModule` and `PrismaService`, ensuring the SQLite data directory exists before Prisma connects.
4. Add the Prisma models from `structure.md`, indexes, and seed data for eight members and representative stored/completed items.
5. Add DTOs and shared constants for zones and item statuses. Validate dates, positive quantities, names, and allowed string values.
6. Add `@Public()` metadata and `AccessCodeGuard`. Protect application routes with `x-access-code`, while leaving `auth/verify` and health checks public. Keep the daily summary protected by default unless an explicit bot deployment requirement is added.

### 3. Implement API modules

#### Auth

- `POST /api/auth/verify`
- Compare the submitted code with `ACCESS_CODE` using a constant-time comparison where practical.
- Return a minimal success response. The client will persist the code and selected user identity locally.

#### Users

- `GET /api/users`
- `POST /api/users`
- Enforce unique, trimmed names and validate optional color values.
- Return stable user fields needed by the owner badge and item forms.

#### Items

- `GET /api/items`
- `POST /api/items`
- `PATCH /api/items/:id`
- `DELETE /api/items/:id`

Support zone, owner, and expiring-day filters. Default list results to `STORED` items ordered by expiry date, then creation time. Enforce positive quantities and prevent invalid status transitions from producing inconsistent records. Consume and discard actions should be idempotent at the UI level and return the updated item.

#### Alerts

- `GET /api/alerts/daily-summary`
- Add `AlertsService.buildDailySummaryText(days = 2)` for stored items whose KST calendar expiry is within the requested window.
- Format D-Day, owner name, zone label, quantity, and shared status consistently.
- Add the 09:00 Asia/Seoul scheduled hook as a logging or service-call integration point. Do not add an external messenger integration in the MVP.

### 4. Define date and timezone behavior before item logic

Use a single explicit conversion policy across DTO parsing, Prisma writes, item filtering, and alert formatting.

- Treat date-only form values as KST calendar dates.
- Normalize comparisons to the start of the KST day and convert to UTC for database queries.
- Store `DateTime` values in SQLite through Prisma in a consistent representation.
- Add tests around UTC midnight, D-0, D-1, D-2, and expired items to prevent local-machine timezone differences.

This decision is required before implementing item filters because a JavaScript `Date` created from a date-only string can otherwise shift the displayed day depending on the server timezone.

### 5. Build the frontend shell and API client

1. Initialize React with Vite, TypeScript, Tailwind CSS, `vite-plugin-pwa`, and `lucide-react`.
2. Add a small API client that reads the local session, attaches `x-access-code`, parses API errors, and clears the session on unauthorized responses.
3. Add session types and local storage helpers for `accessCode`, `userId`, and `userName`.
4. Build the route shell with an entry screen for unauthenticated users and the refrigerator app for authenticated users.
5. Configure PWA manifest, service worker registration, mobile viewport behavior, and an offline fallback that explains when live data is unavailable.

### 6. Build the entry and dashboard screens

#### Entry screen

- Access-code input with clear validation feedback.
- Existing user selection after code verification.
- New-user flow with name and color selection.
- Persist the selected session and navigate to the dashboard.

#### Dashboard

- Expiring-item summary for D-2 and earlier.
- Zone tabs for all, fridge, freezer, and door.
- Mine-only toggle.
- Item cards with D-Day, name, quantity, shared marker, owner color, and consume action.
- Loading, empty, error, and mutation states.
- Floating action button opening the quick registration flow.

Keep dashboard-private components in a screen folder such as `frontend/src/components/pages/fridge/dashboard/`. Use `cn()` for conditional classes, the shared `Tooltip` for icon-only controls, and canonical Tailwind v4 class forms.

### 7. Build quick registration and history

Implement the quick registration bottom sheet or modal with:

- Frequent item chips.
- Today, plus 3, plus 7, plus 14 days, and custom date choices.
- Zone selection.
- Quantity stepper.
- Shared toggle.
- Inline validation and submit feedback.

Add a completed-items view for consumed and discarded records with restore-to-stored and delete actions. Keep this as a separate screen under the fridge domain once it has private sub-components.

### 8. Add deployment and operational files

- Build the frontend and backend with a multi-stage Dockerfile.
- Serve the frontend through NestJS static serving or document the selected Nginx split clearly. Prefer a single application container for the MVP unless static serving introduces a concrete limitation.
- Add Compose configuration with `./data:/app/data`, `TZ=Asia/Seoul`, environment injection, health check, and restart behavior appropriate for a single trusted deployment.
- Add `.env.example` for `DATABASE_URL`, `ACCESS_CODE`, `PORT`, and any frontend API base setting.
- Document local development, migration, seed, Docker startup, backup of the SQLite file, and common failure recovery in `README.md`.

## Verification plan

Run checks after each phase and record actual results before claiming completion.

### Backend checks

- TypeScript build and lint.
- Prisma schema validation and migration against a temporary SQLite database.
- Unit tests for access-code guard, DTO validation, date conversion, item service filters, status updates, and alert formatting.
- API integration test covering verify, user creation, item creation, filtered list, consume, and daily summary.
- Confirm unauthorized requests are rejected and public verification remains accessible.

### Frontend checks

- TypeScript build and lint.
- Component or browser-level tests for login persistence, filters, quick registration, consume action, empty states, and unauthorized reset.
- PWA production build and manifest inspection.
- StyleSeed `ss-build`, `ss-review`, `ss-score`, and `ss-verify` checks before presenting the frontend result, as required by `AGENTS.md`.

### Deployment checks

- Build the Docker image.
- Start Compose with a temporary data directory.
- Verify health, static frontend delivery, API access, SQLite persistence after restart, and the configured Asia/Seoul timezone.

## Acceptance criteria

- A new user can enter the shared code, select or create an identity, and reach the dashboard.
- A user can register an item with zone, quantity, shared flag, and expiry date.
- The dashboard can filter stored items by zone and owner and sort by expiry.
- A user can consume an item with one action and see it leave the stored list.
- The history view can restore or delete completed records.
- The daily summary lists only relevant stored items with correct D-Day values.
- Unauthorized API requests fail, while the public access-code verification endpoint works.
- The app runs from Docker Compose with SQLite data persisted outside the container.
- Relevant build, test, and deployment checks pass with their output inspected.

## Risks and decisions to revisit

- The design uses a shared access code as an application gate. It is suitable for the stated trusted group and does not provide individual authentication or audit-grade security.
- `daily-summary` is specified for bot polling but the global guard rules require headers. The initial plan keeps it protected and leaves a documented public-bot option for a later decision.
- The repository currently has no Git metadata visible to the tool session. No commit will be created. Once Git is available and implementation is verified, the proposed commit message will be `feat: build shared fridge manager MVP`.
