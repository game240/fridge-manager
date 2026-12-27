# Form Control Styling Fix Plan

## Scope

Fix the first UI audit finding only. The add-item and edit-item modals will use the shared input and select atoms already used by the entry screen.

## Changes

- Replace raw text and date inputs with the shared `Input` atom.
- Replace raw storage-zone selects with the shared `Select` atom.
- Give modal field labels a consistent vertical layout and gap.
- Leave quick-choice selected states and detail-row layout for later audit items.

## Verification

- Run frontend lint.
- Run frontend TypeScript build.
- Run frontend format check.
