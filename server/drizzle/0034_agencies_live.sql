-- Each file's agencies still acting on it (agencyLive), written from the rules on every save: an agency's desk counts
-- its open files by post from it. A file with no agency has none; the others are filled at start (ops/columns.ts).
ALTER TABLE "shipments" ADD COLUMN "agencies_live" text[];--> statement-breakpoint
UPDATE "shipments" SET "agencies_live" = '{}' WHERE cardinality("agency_orgs") = 0;--> statement-breakpoint
CREATE INDEX "shipments_agencies_live" ON "shipments" USING gin ("agencies_live");