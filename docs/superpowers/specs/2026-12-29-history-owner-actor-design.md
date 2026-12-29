# History Owner and Actor Display Design

## Goal

Make each consumption history entry distinguish the person who owns the item from the person who recorded the consumption.

## Data source

The history endpoint already includes both relationships. `entry.item.user` is the item owner, and `entry.user` is the action actor. No API or persistence changes are required.

## UI

Keep the existing history card layout and add two separately labeled identity rows below the item name. The first row shows `주인` with the item owner's color and name. The second row shows `먹은 사람` with the actor's color and name. Place the private or shared badge beside the item title because it describes the item. Use the same title treatment in stored-item cards. Show the action timestamp on its own supporting line without a dot separator.

## Acceptance criteria

- Every history entry visibly shows the owner and the person who consumed or discarded it.
- The owner and actor remain distinguishable when they are the same person.
- Existing action, timestamp, quantity, and shared-item information remains visible.
- Stored-item cards use the same scope-badge placement, and API contracts are unchanged.
