# Mobile Title and Item Overflow Plan

## Scope

Prevent long titles, user names, and item names from colliding with controls or creating horizontal overflow on narrow screens.

## Changes

- Allow the entry and dashboard titles to wrap within their available width.
- Give dashboard text columns `min-w-0` so action controls retain their space.
- Allow long item names and user names to wrap in stored-item and history cards.
- Keep avatars, status badges, and action buttons from shrinking.

## Verification

- Run frontend lint.
- Run frontend TypeScript checks.
- Run frontend format check and production build.
