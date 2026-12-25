# Overdue Item UI Emphasis Plan

## Goal

Make items past their KST expiry date immediately distinguishable from items that are expiring soon. Keep `먹었어요` for items that are still within their usable date and provide a separate disposal flow for overdue items.

## Current behavior

- `dayDiff()` returns a positive value for overdue items and `dday()` renders it as `D+N`.
- The item badge uses the same `urgent` class for overdue items and items expiring within two days.
- The dashboard banner counts both overdue and soon-to-expire items, then labels the total as `곧 만료되는 음식`.
- The daily summary includes overdue items but formats them as a generic D-Day line.
- The frontend date calculation uses the browser's local calendar day, while backend date comparison uses KST helpers. The shared status calculation should be aligned before adding visual rules.
- All stored items currently expose the same `먹었어요` action, including overdue items.

## Proposed status model

Add a small frontend helper that maps the day difference to one of three display states.

| State | Condition | Label | Visual intent |
| --- | --- | --- | --- |
| `overdue` | `dayDifference < 0` | `기한 지남` or `D+N` | Strong red background, border, and text |
| `expiring` | `0 <= dayDifference <= 2` | `오늘 만료` or `D-N` | Amber warning treatment |
| `normal` | `dayDifference > 2` | `D-N` | Existing green treatment |

Use `기한 지남` as the primary visible label for overdue items. Keep the elapsed-day value in supporting text when useful, such as `3일 지남`.

## Overdue item action

An overdue item represents a disposal decision rather than a consumed item.

- Show `버렸어요` on overdue item cards.
- Keep `먹었어요` on items whose expiry date is today or later.
- Open the same confirmation modal pattern with overdue-specific copy.
- Use the title `버린 음식으로 처리할까요?`.
- Explain the action with `다음 품목을 폐기 처리합니다.` and show the item name on its own line.
- Use `취소` and `네, 버렸어요` as the modal actions.
- Send `status: 'DISCARDED'` after confirmation.
- Remove the item from the stored list after a successful response.
- Keep the record available to the history view so users can distinguish discarded items from consumed items and restore an incorrectly discarded item to `STORED`.

The API already supports `DISCARDED` as an item status. The implementation should reuse the existing update endpoint and confirmation behavior while changing the label and target status based on the calculated expiry state.

## Implementation steps

### 1. Align date calculations

- Move the frontend day calculation into a utility that calculates calendar-day differences using the KST date boundary.
- Reuse the same state mapping for the D-Day badge, banner counts, and item card class names.
- Add explicit handling for D-0, D-1, D-2, and D+1 cases.

### 2. Update item cards

- Add an `overdue` class and a dedicated badge label for expired items.
- Keep `expiring` styling for items due today through two days from now.
- Add a subtle card border or background tint for overdue items so the state remains visible without relying on color alone.
- Show `먹었어요` for normal and expiring items, and `버렸어요` for overdue items.
- Route both actions through a confirmation modal with status-specific title, explanation, and confirm label.
- Update overdue items to `DISCARDED` and other items to `CONSUMED` after confirmation.
- Add accessible text or an `aria-label` that communicates the expiry state for screen readers.

### 3. Split the dashboard summary banner

- Calculate overdue and expiring counts separately.
- Show an overdue-first banner when one or more items have passed their expiry date.
- Use copy such as `기한이 지난 음식이 N개 있어요` and `먼저 확인해 주세요`.
- Show the current soon-to-expire message when only expiring items exist.
- When both groups exist, show both counts in one banner or two stacked summary rows with different visual treatments.

### 4. Clarify daily summary output

- Format overdue items with an explicit marker such as `[기한 지남]`.
- Keep D-0, D-1, and D-2 formatting for upcoming expiry items.
- Order overdue items before upcoming items, then sort each group by expiry date.
- Preserve the existing owner, zone, quantity, and shared-item information.

### 5. Add focused tests

Frontend tests should cover the state mapping and rendered labels for overdue, today, D-1, D-2, and normal items.

Backend tests should cover daily-summary output for an overdue item and an upcoming item, including ordering and explicit overdue wording.

Manual verification should confirm the following.

- An overdue card is visibly stronger than an expiring card.
- The banner copy matches the items currently shown.
- The `먹었어요` button opens the confirmation modal and still consumes the item after confirmation.
- An overdue item displays `버렸어요`, opens the disposal confirmation modal, and changes to `DISCARDED` after confirmation.
- The item disappears from the stored list after confirmation.
- A discarded item remains available in the history view and can be restored to `STORED`.
- The display remains correct around KST midnight.

## Acceptance criteria

- Users can identify overdue items at a glance from both badge text and card styling.
- Overdue and soon-to-expire counts are not combined under a misleading label.
- Daily summaries explicitly identify overdue items.
- Date-state behavior is consistent between frontend display and backend summaries under the Asia/Seoul timezone.
- `pnpm format:check`, `pnpm lint`, `pnpm build`, and the focused tests pass.

## Open implementation decision

The plan uses `기한 지남` as the main overdue label because it communicates the state more directly than `D+N`. The elapsed value can remain as supporting information if the final card layout has enough space.
