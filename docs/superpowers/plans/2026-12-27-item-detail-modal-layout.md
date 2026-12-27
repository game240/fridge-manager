# Item Detail Modal Layout Plan

## Scope

Improve the information rows in the item detail modal so labels and values have a clear visual hierarchy on narrow and wide screens.

## Changes

- Render detail fields as simple label and value rows without an outer box.
- Align labels and values with compact spacing that supports long values.
- Keep the existing item values and expiry-state color treatment.
- Add an accessible name and visible focus state to the close control while touching the modal.

## Verification

- Run frontend lint.
- Run frontend TypeScript checks.
- Run frontend format check and production build.
