-- Viv-a-cious price list: "from" prices, day-restricted specials, and menu order.
ALTER TABLE "Service" ADD COLUMN "priceFrom" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Service" ADD COLUMN "bookableDays" INTEGER[] DEFAULT ARRAY[]::INTEGER[];
ALTER TABLE "Service" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;
