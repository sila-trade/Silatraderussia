-- the files without a post take back the empty one, then the column is required again
UPDATE "shipments" SET "post" = '' WHERE "post" IS NULL;--> statement-breakpoint
ALTER TABLE "shipments" ALTER COLUMN "post" SET NOT NULL;
