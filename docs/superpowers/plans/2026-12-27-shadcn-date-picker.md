# shadcn Date Picker Implementation Plan

## Scope

Replace the custom native date field with a shadcn-style date picker for the add-item and edit-item modals.

## Changes

- Initialize shadcn/ui with `components.json` and the project `@` import alias.
- Install `calendar` and `popover` through the official shadcn CLI into the shared atoms directory.
- Update the item-domain `DateField` to use a full-width button, popover, and calendar selection.
- Keep the existing `YYYY-MM-DD` API value and Korean display formatting.
- Preserve the quick expiry shortcuts.

## Verification

- Run frontend lint, TypeScript checks, format check, and production build.
- Verify both item modals reference the CLI-generated date picker components.
