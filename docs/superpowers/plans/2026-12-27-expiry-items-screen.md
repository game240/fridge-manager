# Expiry Items Screen Implementation Plan

## Scope

Add a dedicated overdue and soon-to-expire view and connect the dashboard alert to it.

## Implementation steps

1. Add a validated `GET /items/expiry` backend endpoint with `state`, `zone`, and `mineUserId` query parameters.
2. Use KST day boundaries and return `{ state, count, items }` for stored overdue or expiring items.
3. Add a frontend API client method for the dedicated expiry endpoint.
4. Add dashboard view state for `stored`, `history`, and `expiry`, plus an expiry filter state.
5. Extract the expiry list into a screen component that fetches the selected state from the API.
6. Add a header back control and overdue or expiring filter controls.
7. Replace the non-interactive dashboard alert sections with buttons that open the matching expiry filter.
8. Reuse the current item card action behavior and detail modal flow, then refresh the expiry query after an action.
9. Preserve zone and mine filters when returning to the stored view.
10. Add empty, loading, error, and retry states for the expiry screen.

## Verification

- Run frontend lint.
- Run frontend TypeScript checks.
- Run frontend format check and production build.
- Run backend lint and build.
- Smoke-test both expiry states with the API and verify invalid state values return a validation error.
- Verify both dashboard alert variants open the expected expiry filter.
- Verify the back control returns to the stored view without losing filters.
