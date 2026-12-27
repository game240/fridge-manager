# Modal Accessibility Plan

## Scope

Improve keyboard and assistive-technology behavior for the item add, edit, detail, and consume-confirmation modals.

## Changes

- Add shared Escape handling and focus containment for open modals.
- Focus the first available control when a modal opens unless the modal already has an autofocus field.
- Restore focus to the previously focused element when possible.
- Add dialog labels and explicit refs to all item modals.

## Verification

- Run frontend lint.
- Run frontend TypeScript checks.
- Run frontend format check and production build.
