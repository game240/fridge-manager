# Partial Consumption and History Design

## Goal

Allow people to consume part of an item's remaining quantity while preserving an append-only record of who consumed what and when. Items remain visible while quantity remains and move to the consumed state only after the remaining quantity reaches zero.

## Current behavior

`FridgeItem.quantity` is currently used as the stored quantity. The consume button updates the item status to `CONSUMED`, which removes it from the default stored-item query. The existing UI already supports entering and editing an integer quantity, but it consumes the whole item in one action and stores no actor or timestamp.

## Decisions

- Quantities are positive integers.
- A consume action records one actor and one positive quantity.
- A partial consume decrements the item's remaining quantity and keeps its status as `STORED`.
- A consume action that reaches zero sets the item status to `CONSUMED`.
- History is append-only and visible to all users who can access the fridge.
- Existing consumed rows cannot be assigned a reliable actor or timestamp. They remain queryable with missing history metadata.

## Data model

Keep `FridgeItem.quantity` as the remaining quantity and add `initialQuantity` for the original quantity. Add `FridgeItemHistory` with the item, action, actor, event quantity, remaining quantity, and event timestamp. History supports both `CONSUMED` and `DISCARDED` actions so disposal can follow the same audit path.

The item-to-history relationship uses restrictive deletion. A normal consumer flow never deletes an item or its history.

## API

Add `POST /items/:id/consume` with `{ userId, quantity }`. The server validates the user, item status, and requested quantity, then updates the item and creates history in one transaction. Reject zero, negative, and over-limit quantities.

Add `GET /items/history` with optional `userId` and `action` filters. Return item and actor details, event quantity, remaining quantity, and timestamp.

Keep item listing focused on current stored items. Status transitions are handled by explicit action endpoints instead of accepting arbitrary status changes through the item edit endpoint.

## UI

The consume confirmation dialog contains an integer quantity stepper bounded by the item's remaining quantity. It names the current user and states the resulting remaining quantity. The item card displays remaining quantity. A history view displays each event with the item name, event quantity, actor, timestamp, and remaining quantity.

## Identity note

The existing application identifies a person through the selected client-side user ID after entering the shared access code. The first implementation keeps that trust model and validates that the ID exists. A server-issued per-user session can be added later if attribution must resist client impersonation.

## Acceptance criteria

- Consuming less than the remaining quantity leaves the item stored with the reduced quantity.
- Consuming exactly the remaining quantity records the event and hides the item from the stored list.
- Every successful consume event includes the selected user and a server timestamp.
- Invalid quantities and concurrent over-consumption are rejected.
- Refreshing the app preserves both remaining quantities and history.
