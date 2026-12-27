# Mobile Bottom Sheet Stability Plan

## Scope

Keep the add and edit bottom sheets usable on mobile screens with safe-area insets, internal scrolling, and background scroll locking.

## Changes

- Add a shared body-scroll lock hook for item modals.
- Use dynamic viewport height for the sheet max height.
- Add bottom safe-area padding for devices with a home indicator.
- Keep overscroll inside the sheet while it is open.

## Verification

- Run frontend lint.
- Run frontend TypeScript checks.
- Run frontend format check and production build.
