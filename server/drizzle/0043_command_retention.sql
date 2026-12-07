-- The command log kept by days, and the uploads it named marked on the upload itself (QA AR-11)
ALTER TABLE "blobs" ADD COLUMN "named_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "commands" ADD COLUMN "erased_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "commands_kept" ON "commands" USING btree ("created_at") WHERE "commands"."erased_at" is null;--> statement-breakpoint
-- once: every upload a command named so far, read from the log for the last time
UPDATE "blobs" b SET "named_at" = b."created_at"
 WHERE EXISTS (SELECT 1 FROM "commands" c WHERE c."status" <> 'refused' AND c."args"::text LIKE '%' || b."sha256" || '%');
