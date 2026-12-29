# History Owner and Actor Display Plan

## Implementation

- Update the history card in `DashboardPage.tsx` to render labeled owner and actor identity rows using `entry.item.user` and `entry.user`.
- Move the scope badge beside the item title and render the timestamp on its own line without a dot separator.
- Apply the same scope-badge placement to stored-item cards.
- Preserve existing timestamp, action, quantity, and shared-item metadata.
- Use the existing color-dot treatment and `cn()` utility for styling.

## Verification

- Run frontend formatting checks, lint, and build.
- Inspect the diff to confirm only the history presentation and supporting design documents changed.
