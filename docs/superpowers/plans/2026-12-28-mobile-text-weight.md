# Mobile Text Weight Plan

## Scope

Increase the weight of small mobile labels, metadata, descriptions, and empty states so they remain readable without making headings, status badges, or primary actions heavier.

## Changes

- Apply medium weight to small navigation labels, filters, metadata, descriptions, and empty states.
- Keep existing bold and extra-bold treatments for headings, selected states, status badges, and primary actions.
- Apply the same treatment across the dashboard, expiry screen, entry flow, and item modals.

## Verification

- Run frontend lint and TypeScript checks.
- Run frontend format check and production build.
- Check that the weight changes do not introduce wrapping or overflow in the mobile layouts.
