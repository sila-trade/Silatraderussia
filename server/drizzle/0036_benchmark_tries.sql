ALTER TABLE "ref_benchmarks" ALTER COLUMN "fetched_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "ref_benchmarks" ADD COLUMN "checked_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "ref_benchmarks" ADD COLUMN "failures" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ref_benchmarks" ADD COLUMN "failed_since" timestamp with time zone;--> statement-breakpoint
-- the rows as kept before: the last try's time was fetched_at, and a failed row's fetched_at the failure's
UPDATE "ref_benchmarks" SET "checked_at" = "fetched_at";--> statement-breakpoint
UPDATE "ref_benchmarks" SET "failures" = 1, "failed_since" = "fetched_at" WHERE "error" IS NOT NULL;--> statement-breakpoint
UPDATE "ref_benchmarks" SET "fetched_at" = NULL WHERE "error" IS NOT NULL AND "usd_kg" IS NULL;--> statement-breakpoint
-- a product recorded as having nothing on Comtrade may have been a failed answer read as none: asked again
DELETE FROM "ref_benchmarks" WHERE "usd_kg" IS NULL AND "error" IS NULL;
