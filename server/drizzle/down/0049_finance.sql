-- Sila's fee settings go back to the server's configuration (BILLING); amounts back to whole roubles (each row's data
-- keeps the kopecks)
DROP TABLE IF EXISTS "finance";
ALTER TABLE "billing_ledger" ALTER COLUMN "rub" SET DATA TYPE integer USING round("rub")::integer;
