# Mistaken Item Deletion Design

## Goal

Allow users to remove an item that was registered by mistake while preserving consumption and disposal history.

## Current state

The backend already exposes `DELETE /items/:id`, and it currently allows deletion when an item has `STORED` status. The frontend API client has no delete method, and the item detail modal has no deletion action. `FridgeItemHistory` uses a restrictive relation, so deleting an item with recorded actions would violate the history audit trail.

## Decisions

- Start deletion from the item detail modal. The stored-item card keeps its existing consume or discard action as the primary action.
- Require an explicit confirmation step that names the item and explains that deletion cannot be undone.
- Allow deletion only for `STORED` items with no history entries. The server returns a clear client error when an item has already been consumed or discarded, including a partial-consumption item that remains stored.
- Restrict deletion to the registered owner. The client sends the current user ID, and the server compares it with the item's `userId` before deleting.
- After a successful delete, remove the item from the dashboard state, close the detail and confirmation UI, and preserve the active zone and ownership filters.
- Keep the item and history database schema unchanged.

## API behavior

Keep `DELETE /items/:id` as the endpoint and require a `userId` query parameter. Add an explicit owner and history check before deletion so permission and foreign-key failures become predictable responses. Preserve `404` for an unknown item, `403` for a non-owner, and `400` for non-stored or history-bearing items.

Add a typed `api.deleteItem(id)` client method. The method only needs the deleted item identifier to update local state.

## UI behavior

Add a secondary destructive `삭제하기` action to `ItemDetailModal`. Opening it shows an in-context confirmation with the item name, an irreversible-action warning, cancel, and confirm buttons. Disable the confirm action while the request is pending and render API errors without closing the dialog.

On success, the dashboard removes the item from `items`, closes the confirmation and detail modal, and shows the normal stored-item count. The item remains absent after a reload because the server has deleted it.

## Acceptance criteria

- A stored item with no history can be deleted from its detail modal after confirmation.
- Cancel, scrim click, and Escape leave the item unchanged.
- Consumed, discarded, and partially consumed items cannot be deleted, and the user sees a clear error.
- Unknown item IDs return a not-found response.
- The item list, filters, and stored count update after successful deletion.
- Existing consume, discard, edit, and history behavior remains unchanged.
