# Expiry Items Screen Design

## Goal

Give users a focused screen for overdue and soon-to-expire items. The dashboard alert should open the relevant list directly.

## User flow

1. The dashboard calculates overdue and expiring counts with the existing `expiryState` rule.
2. The alert becomes a keyboard-accessible button.
3. Clicking an overdue alert opens the expiry screen with the overdue filter selected.
4. Clicking an expiring alert opens the expiry screen with the expiring filter selected.
5. Users can switch between overdue and expiring filters on the screen.
6. The back action returns to the stored-items view and preserves the existing zone and mine filters.
7. Users can open the existing item detail and consume or discard flows from the expiry list.

## Screen structure

- Header with a back button, title, and current result count
- Two filter controls for overdue and expiring items
- Reuse the existing item-card visual language and action handlers
- Empty state that explains when the selected filter has no items

## Data behavior

- Use a dedicated `GET /items/expiry` endpoint for the expiry screen.
- Require a `state` query value of `overdue` or `expiring`.
- Accept the existing `zone` and `mineUserId` filters so the expiry screen preserves the dashboard scope.
- Return `{ state, count, items }` with only stored items matching the selected state.
- Define overdue as before the current KST day and expiring as today through two days from now.
- Use the backend KST date utilities for the range boundaries.

## Accessibility

- The alert uses a button element with an accessible name.
- The back control has an accessible name.
- The selected expiry filter exposes its state with `aria-pressed`.
- Item actions retain the existing labels and event handling.

## Responsive behavior

- Use the existing centered dashboard column and mobile spacing.
- Keep the screen usable at narrow widths with wrapping item names and fixed action controls.
- Keep the fixed add button available from the expiry screen.

## Decisions

- Use dashboard view state instead of adding a routing dependency.
- Open overdue items first when both overdue and expiring items exist, then let users switch filters.
- Fetch each selected expiry state from the dedicated endpoint instead of filtering the dashboard list in the browser.
