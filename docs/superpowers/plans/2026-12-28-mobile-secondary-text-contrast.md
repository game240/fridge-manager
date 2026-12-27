# Mobile Secondary Text Contrast Plan

## Scope

Improve the readability of small supporting text on the mobile item flows without changing the existing layout or status colors.

## Changes

- Darken owner, timestamp, description, and empty-state text used at 11px and 12px sizes.
- Keep error, expiry, and status colors semantically distinct.
- Apply the same supporting-text hierarchy across stored items, history, expiry items, modals, and entry feedback.
- Verify the result at the existing narrow mobile layout and check that wrapping remains stable.

## Verification

- Run frontend lint and TypeScript checks.
- Run frontend format check and production build.
- Review the changed color usages and confirm no generated build-info files remain modified.
