ALTER TABLE "messages" ADD COLUMN "by_person" text;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "to_person" text;--> statement-breakpoint
-- who wrote each message kept before: its person, from the message itself
UPDATE "messages" SET "by_person" = "data"->>'by' WHERE "by_person" IS NULL;
