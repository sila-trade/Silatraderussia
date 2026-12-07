-- the marks go; the sweep reads the command log again
DROP INDEX "commands_kept";--> statement-breakpoint
ALTER TABLE "commands" DROP COLUMN "erased_at";--> statement-breakpoint
ALTER TABLE "blobs" DROP COLUMN "named_at";
