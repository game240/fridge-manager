# Modal Form Spacing and Button Refinement Plan

## Scope

Refine the add-item and edit-item modals after the shared field controls were introduced. This change focuses on field rhythm, button borders, and interactive states.

## Changes

- Use one grid gap rhythm for modal sections.
- Remove overlapping margin and gap utilities from nested field groups.
- Give quick-choice and quantity controls visible borders and focus states.
- Keep primary and secondary actions visually distinct.
- Apply the same control treatment to add and edit flows.

## Verification

- Run frontend lint and TypeScript checks.
- Run frontend format check and production build.
- Capture the add modal at mobile width for visual verification.
