-- Add original quantity for existing and new items
ALTER TABLE "FridgeItem" ADD COLUMN "initialQuantity" INTEGER NOT NULL DEFAULT 1;
UPDATE "FridgeItem" SET "initialQuantity" = "quantity";

-- Keep an append-only record for item state changes
CREATE TABLE "FridgeItemHistory" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "itemId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "remainingQuantity" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "occurredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FridgeItemHistory_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "FridgeItem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FridgeItemHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "FridgeItemHistory_itemId_occurredAt_idx" ON "FridgeItemHistory"("itemId", "occurredAt");
CREATE INDEX "FridgeItemHistory_action_occurredAt_idx" ON "FridgeItemHistory"("action", "occurredAt");
CREATE INDEX "FridgeItemHistory_userId_occurredAt_idx" ON "FridgeItemHistory"("userId", "occurredAt");
