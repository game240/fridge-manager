# Mistaken Item Deletion Implementation Plan

## 1. Backend safety

- Update `ItemsController.remove` in `backend/src/items.module.ts` to check for history entries before deleting.
- Require the requesting user ID and reject deletion when it does not match the item's owner.
- Keep the existing `STORED` status guard and return a clear `BadRequestException` for processed or history-bearing items.
- Add or update backend coverage for successful deletion, missing items, processed items, and partial-consumption items.

## 2. Frontend API and state

- Add `api.deleteItem(id, userId)` to `frontend/src/api.ts` with a typed delete response.
- Add dashboard deletion state and a request handler in `frontend/src/components/pages/items/DashboardPage.tsx`.
- Remove the deleted item from local state and close the detail and confirmation UI after success.
- Keep the existing zone, ownership, and expiry refresh behavior intact.

## 3. Detail and confirmation UI

- Extend `ItemDetailModal` with a secondary destructive delete action and an explicit confirmation state.
- Show the item name, irreversible-action warning, cancel, confirm, loading, and API-error states.
- Preserve dialog keyboard behavior, scrim handling, and existing edit action.
- Use `cn()` for conditional classes and keep the control within the items page domain.

## 4. Verification

- Run the focused backend API tests for deletion rules.
- Run `pnpm format:check`, `pnpm lint`, and `pnpm build`.
- Verify manually that a newly registered item can be deleted, a canceled confirmation preserves it, and an item with partial history receives the server error.
- Confirm the final diff excludes unrelated generated files.
