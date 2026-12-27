# Expiry Date Field Refinement Plan

## Scope

Improve the expiry-date controls in the add-item and edit-item modals. The quick date choices should use the available width, and the date field should open from the entire visible control instead of relying on the browser's small calendar icon.

## Changes

- Add a reusable item-domain `DateField` with a full-width clickable surface.
- Keep a visually hidden native date input and open its picker from the full-width button.
- Show a visible calendar icon and a Korean-formatted date value.
- Arrange the four quick date choices in an equal-width grid.
- Reuse the field in both add and edit modals.

## Verification

- Run frontend lint, TypeScript checks, format check, and production build.
- Capture the add modal at mobile width and confirm the full field is visually clickable.
