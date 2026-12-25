# Item Detail and Edit Modal Plan

## Goal

Let users inspect a stored item and update its editable details without leaving the refrigerator dashboard. The interaction should support the existing expiry-state actions, shared-item indicator, and KST date handling.

## Current state

- Item cards show name, quantity, owner, shared status, expiry badge, and the consume or discard action.
- The API already supports `PATCH /api/items/:id` for quantity, expiry date, status, shared flag, and zone.
- The dashboard has a quick-add bottom sheet and a consume or discard confirmation modal.
- There is no item detail view or edit trigger on the card.

## Proposed interaction

Clicking the item card body opens a bottom sheet or modal with the selected item's details. The action button remains independent so users can consume or discard an item without opening the editor.

### Detail view

Show the following fields in a readable summary.

- Item name
- Quantity
- Storage category, either `냉장` or `냉동`
- Expiry date in Korean date format
- Relative expiry state, including `기한 지남`, `오늘 만료`, `D-1`, or `D-2`
- Owner name and color marker
- Shared status
- Created date when the information is useful

Provide `수정` and `닫기` actions. Keep the existing consume or discard action available from the card and from the detail view if the modal layout supports it without duplicating destructive actions confusingly.

### Edit view

The edit form should reuse the quick-add controls where possible.

- Name as a required trimmed text field
- Quantity with the existing stepper
- Expiry date with date input and shortcut choices
- Storage category selector with 냉장 and 냉동
- Shared item toggle
- Save and cancel buttons

Do not allow changes to the owner from the edit modal. The current item owner remains associated with the record.

## Expiry-state behavior

- Use the same KST-based expiry state helper as the dashboard card.
- Show an overdue warning near the expiry field when the item has passed its date.
- Keep `버렸어요` and `먹었어요` behavior consistent with the item card.
- If the user edits an overdue item's expiry into today or a future date, the card should return to the normal consume action after reload.
- If the user edits a stored item into a past date, the card should immediately use overdue styling and the `버렸어요` action.

## API and data handling

- Add a typed `updateItem` payload in the frontend API client.
- Send only changed editable fields when saving.
- Convert the date-only form value through the existing backend KST parser.
- Keep `status` unchanged when editing item details unless the user uses the explicit consume or discard action.
- Refresh the dashboard item list after a successful save and close the modal.
- Keep the modal open and show the API error when validation or persistence fails.

## Component structure

Place private components in the fridge dashboard screen folder when the screen is split into multiple files.

- `ItemDetailModal` for the read-only summary
- `ItemEditModal` for the form
- A small screen-local helper for date formatting and editable form state

Keep shared controls in the existing shared UI layers only if another domain needs them. Use `cn()` for conditional classes and the shared tooltip component for icon-only controls.

## Accessibility and interaction details

- Use `role="dialog"`, `aria-modal="true"`, and a labelled heading.
- Close on the close button and scrim click.
- Support Escape to close when the modal is open.
- Preserve focus within the modal where practical.
- Use visible labels for all editable fields.
- Disable save while a request is pending and prevent duplicate submissions.
- Announce validation and API errors near the relevant form controls.

## Verification plan

- Open an item card and confirm all current values are shown.
- Edit quantity, expiry date, storage category, and shared status independently.
- Verify a successful save updates the dashboard card without a full page reload.
- Verify invalid names, invalid quantities, invalid dates, and invalid categories show errors.
- Verify an overdue item keeps `버렸어요` until its expiry date is updated.
- Verify an item changed to an overdue date gains overdue styling after save.
- Verify cancel and scrim close discard unsaved edits.
- Run `pnpm format:check`, `pnpm lint`, `pnpm build`, and focused component or API tests.

## Acceptance criteria

- Users can open item details from the dashboard card.
- Users can edit all permitted item fields and save changes successfully.
- Owner identity remains unchanged.
- Existing consume, discard, confirmation, and overdue-state behavior remains consistent.
- KST date behavior matches item creation and alert-summary behavior.
- Loading, validation, API error, cancel, and successful save states are visible and predictable.
