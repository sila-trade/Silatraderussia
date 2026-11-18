CREATE TABLE "dcsa_envelopes" (
	"reference" text PRIMARY KEY NOT NULL,
	"direction" text NOT NULL,
	"partner" text NOT NULL,
	"td_checksum" text NOT NULL,
	"last_entry_checksum" text NOT NULL,
	"envelope" jsonb NOT NULL,
	"missing" text[] DEFAULT '{}'::text[] NOT NULL,
	"state" text NOT NULL,
	"response" jsonb,
	"doc" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dcsa_partners" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"platform" text,
	"org" text,
	"base_url" text,
	"keys" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"inbound_key_hash" text,
	"outbound_sealed" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "dcsa_envelopes_td" ON "dcsa_envelopes" USING btree ("td_checksum");--> statement-breakpoint
CREATE INDEX "dcsa_envelopes_last" ON "dcsa_envelopes" USING btree ("last_entry_checksum");--> statement-breakpoint
CREATE UNIQUE INDEX "dcsa_partners_inbound" ON "dcsa_partners" USING btree ("inbound_key_hash");--> statement-breakpoint
CREATE INDEX "dcsa_partners_platform" ON "dcsa_partners" USING btree ("platform");
