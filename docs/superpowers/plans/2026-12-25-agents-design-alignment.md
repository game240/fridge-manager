# AGENTS and Design Alignment Plan

## Goal

Align the implemented project with the repository rules in `AGENTS.md` and the product design in `docs/structure.md`. Preserve the working MVP behavior while improving component boundaries, styling consistency, accessibility, documentation accuracy, and verification coverage.

## Findings

### Frontend structure

- `frontend/src/App.tsx` currently contains the entry screen, dashboard, quick-add modal, item detail modal, item edit modal, expiry-state logic, and action confirmations.
- `frontend/src/components/ui/switch.tsx` exists as a shared UI component, but the component tree does not contain the required `atoms/`, `molecules/`, `organisms/`, `templates/`, or `pages/<domain>/` structure.
- Dashboard-private components are not colocated under a fridge screen folder.
- The current `Switch` is domain-agnostic and can remain under the shared UI area after the shared component layout is established.

### Styling

- The product design specifies Tailwind CSS, while the current frontend uses a large global `styles.css` file with handcrafted CSS.
- `cn()` exists and is used by conditional classes.
- No shared `Tooltip` component exists, even though `AGENTS.md` requires it for icon-only controls.
- StyleSeed `ss-build`, `ss-review`, `ss-score`, and `ss-verify` are unavailable in the current session, so those checks have not been run.

### Product design and implementation drift

- `docs/structure.md` still describes the original `DOOR` category in some historical sections, while the implementation supports only `FRIDGE` and `FREEZER`.
- The document describes `daily-summary` as an optional public bot endpoint, while the implementation protects it with the access-code guard.
- The frontend currently handles expired items as `DISCARDED` and supports consume/discard confirmation, but the original phase checklist still describes only the initial consume flow.
- The design calls for a history or cleanup screen, while the implementation has no completed-items screen yet.
- The API contract and DTO behavior should explicitly document item name updates and the status-aware consume/discard action.

## Implementation sequence

### 1. Establish the frontend component tree

Create the domain and shared folders required by `AGENTS.md`.

```text
frontend/src/components/
  atoms/
    Button.tsx
    Switch.tsx
    Tooltip.tsx
  molecules/
    ItemExpiryBadge.tsx
    OwnerBadge.tsx
  organisms/
    ItemCard.tsx
    ItemDetailModal.tsx
    ItemEditModal.tsx
    QuickAddSheet.tsx
  pages/
    fridge/
      EntryPage.tsx
      DashboardPage.tsx
      dashboard/
        ExpirySummary.tsx
        itemActions.ts
```

Keep components domain-agnostic in shared layers. Keep fridge-specific copy, expiry-state rules, and item actions under `pages/fridge/` or its screen folders. Move private modal and card components out of `App.tsx` once the screen folder is established.

### 2. Define screen-local domain helpers

- Move expiry state and KST calendar-day logic into a plain module under the fridge dashboard screen.
- Keep `Item` API types in the API or domain type module rather than embedding update payload assumptions in components.
- Add explicit helpers for consume and discard action labels, modal copy, target status, and accessible descriptions.
- Preserve the distinction between `CONSUMED`, `DISCARDED`, and `STORED`.

### 3. Add shared accessibility primitives

- Move the current Radix switch into the shared atoms layer and keep its `cn()` usage.
- Add a shared `Tooltip` component for icon-only close, logout, and other controls where a visible label is unavailable.
- Add a shared dialog primitive or document the modal behavior used by the page organisms.
- Support Escape-to-close, focus management, labelled headings, and visible error messaging for every modal.

### 4. Resolve the styling strategy

Choose one implementation path after reviewing the current UI and the StyleSeed workflow.

- If Tailwind is retained, initialize Tailwind v4, move reusable tokens into the Tailwind theme, and convert modified components from global CSS to canonical utility classes.
- If the existing CSS approach is retained for the MVP, update `AGENTS.md` or the product implementation notes so the styling rule matches the actual project decision. Keep `cn()` and the shared component boundaries in either case.

Do not perform a broad visual rewrite during this alignment task. Convert screen components incrementally and preserve the current mobile layout.

### 5. Update product documentation

Revise `docs/structure.md` so it matches the implemented behavior.

- Remove remaining `DOOR` references and document `FRIDGE` and `FREEZER` only.
- Document the current overdue-item behavior and `DISCARDED` status.
- Document the item detail and edit modal fields.
- Document the confirmation flows for `먹었어요` and `버렸어요`.
- Clarify whether `daily-summary` remains protected by `x-access-code` or becomes public for bot polling.
- Add the completed-items history screen as a remaining feature if it is still out of scope for the current MVP.
- Add a translation hint table at the top of product documentation as required by `AGENTS.md`.

### 6. Add the missing history screen

Implement the planned cleanup screen after the component alignment work.

- Query `CONSUMED` and `DISCARDED` items.
- Show the completion state, owner, quantity, zone, and completion-relevant dates.
- Provide restore-to-`STORED` for mistaken actions.
- Provide permanent deletion only after an explicit confirmation.
- Keep stored dashboard queries limited to `STORED` items.

### 7. Verification and tooling

- Add focused tests for expiry-state mapping, consume/discard payloads, item edit validation, and modal state transitions.
- Add API integration coverage for item update name changes, status changes, invalid zones, and invalid quantities.
- Run `pnpm format:check`, `pnpm lint`, `pnpm build`, and the focused tests.
- Run the StyleSeed commands when the required skills become available.
- Remove generated `frontend/tsconfig.tsbuildinfo` from version control and ignore it in `.gitignore`.

## Acceptance criteria

- `App.tsx` is a small application shell with screen composition and session routing.
- Domain-specific components live under `components/pages/fridge/`.
- Shared UI components remain domain-agnostic and follow the one-way dependency direction.
- Icon-only controls use the shared tooltip component.
- The styling decision is documented and consistent with the implementation.
- Product documentation matches the two storage categories, overdue behavior, modal flows, and API authentication.
- History and restore behavior is either implemented or explicitly recorded as remaining MVP scope.
- Formatting, lint, build, and focused tests pass.

## Deferred decision

The existing product design names Tailwind CSS, while the current UI has already been implemented in global CSS. The alignment work should make that choice explicit before converting a large number of components.
