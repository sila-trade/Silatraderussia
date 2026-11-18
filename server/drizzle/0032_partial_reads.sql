-- A screen fetching a change again (core/projection.ts, docs/architecture/ARCHITECTURE.md §5): who is on each file read
-- from columns, not from each file's whole document, and each of the viewer's lists by the time its rows were last
-- written. The new columns are filled from the files as they are.
ALTER TABLE "shipments" ADD COLUMN "forwarder" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "agent" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "line" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "awaiting_broker" text;--> statement-breakpoint
ALTER TABLE "shipments" ADD COLUMN "broker_asked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "shipments" SET "forwarder" = data->>'forwarder', "agent" = data->>'agent', "line" = data->>'line', "awaiting_broker" = data->>'awaitingBroker', "broker_asked" = data->>'brokerAskedAt' IS NOT NULL;--> statement-breakpoint
CREATE INDEX "audit_created" ON "audit" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "mails_updated" ON "mails" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "messages_updated" ON "messages" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "notices_updated" ON "notices" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "shipments_awaiting_broker" ON "shipments" USING btree ("awaiting_broker");