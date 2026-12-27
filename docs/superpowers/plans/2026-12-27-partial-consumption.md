# Partial Consumption Implementation Plan

## 1. Persistence

- Extend the Prisma schema with `initialQuantity` and `FridgeItemHistory`.
- Add relations from items and users to history.
- Create a SQLite migration that backfills `initialQuantity` from existing `quantity` values.
- Add indexes for item history and action/time queries.

## 2. Backend

- Add DTO validation for consume requests.
- Implement the transactional consume endpoint.
- Reject invalid users, non-stored items, and quantities above the remaining amount.
- Return the updated item with its user details.
- Add history listing with user and item includes.
- Remove status transitions from the general item update payload.

## 3. Frontend

- Extend item and history types and API methods.
- Add quantity selection to the consume confirmation dialog.
- Pass the current user ID and selected quantity to the backend.
- Show remaining quantity on stored item cards and details.
- Add a history section with actor, timestamp, event quantity, and remaining quantity.
- Refresh stored items and history after a successful action.

## 4. Verification

- Run Prisma generation and migration checks.
- Run backend lint, tests, and build.
- Run frontend lint, format check, and build.
- Verify partial, exact, invalid, and repeated consumption flows against a local database.
