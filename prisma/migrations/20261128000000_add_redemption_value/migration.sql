-- Voucher value used to borrow the earning unit (currencyUnitAmount). Give it its
-- own column, seeded from the old value so existing balances keep their worth.
ALTER TABLE "LoyaltyConfig" ADD COLUMN "redemptionValue" DOUBLE PRECISION NOT NULL DEFAULT 10;
UPDATE "LoyaltyConfig" SET "redemptionValue" = "currencyUnitAmount";
