-- the columns go; what they held is in each row's data (rows.ts writes them again)
DROP INDEX IF EXISTS "shipments_closed_at";
DROP INDEX IF EXISTS "notices_shipment";
ALTER TABLE "shipments" DROP COLUMN IF EXISTS "closed_at";
ALTER TABLE "notices" DROP COLUMN IF EXISTS "shipment";
