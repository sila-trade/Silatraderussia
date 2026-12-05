-- 0039 taken back: the messages lose the columns of who wrote each and whom it is to (they stay in each message's data)
ALTER TABLE "messages" DROP COLUMN "to_person";--> statement-breakpoint
ALTER TABLE "messages" DROP COLUMN "by_person";
