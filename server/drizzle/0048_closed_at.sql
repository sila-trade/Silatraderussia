ALTER TABLE "notices" ADD COLUMN "shipment" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "closed_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "notices_shipment" ON "notices" USING btree ("shipment");--> statement-breakpoint
CREATE INDEX "shipments_closed_at" ON "shipments" USING btree ("closed_at");--> statement-breakpoint
-- (the files saved before: when each closed, as engine.ts closedAt says it, from what the row holds; a file saved from now
-- on has it written by the rules core, rows.ts)
UPDATE "shipments" SET "closed_at" = (CASE WHEN "cancelled" THEN ("data"->'cancelled'->>'at')::timestamptz
  WHEN "decl_state" IN ('approved', 'filed', 'audited', 'released') THEN coalesce("data"->'declaration'->'release'->>'at', "data"->'declaration'->>'approvedAt', "data"->'declaration'->>'filedAt', "updated_at"::text)::timestamptz END);--> statement-breakpoint
-- (and the file each notice is about, from its link)
UPDATE "notices" SET "shipment" = substring("data"->>'href' from '[?&]id=([^&#]+)') WHERE substring("data"->>'href' from '[?&]id=([^&#]+)') IN (SELECT "id" FROM "shipments");
