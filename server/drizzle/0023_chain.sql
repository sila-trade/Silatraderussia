CREATE TABLE "chain_acts" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"shipment" text NOT NULL,
	"ref" text NOT NULL,
	"from_org" text NOT NULL,
	"by_person" text,
	"payload" jsonb NOT NULL,
	"seq" bigserial NOT NULL,
	"state" text DEFAULT 'pending' NOT NULL,
	"signer" text,
	"signature" text,
	"tx" text,
	"block" bigint,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"done_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "chain_companies" (
	"org" text PRIMARY KEY NOT NULL,
	"inbox" text NOT NULL,
	"signer" text NOT NULL,
	"state" text DEFAULT 'new' NOT NULL,
	"tx" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chain_files" (
	"shipment" text PRIMARY KEY NOT NULL,
	"seen" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chain_tokens" (
	"token" text PRIMARY KEY NOT NULL,
	"act" text NOT NULL,
	"doc" text NOT NULL,
	"from_org" text NOT NULL,
	"to_org" text NOT NULL,
	"digest" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "chain_acts_state" ON "chain_acts" USING btree ("state","kind","seq");--> statement-breakpoint
CREATE INDEX "chain_acts_shipment" ON "chain_acts" USING btree ("shipment");--> statement-breakpoint
CREATE UNIQUE INDEX "chain_acts_ref" ON "chain_acts" USING btree ("kind","ref");--> statement-breakpoint
CREATE INDEX "chain_tokens_doc" ON "chain_tokens" USING btree ("doc");--> statement-breakpoint
CREATE INDEX "chain_tokens_digest" ON "chain_tokens" USING btree ("digest");--> statement-breakpoint
CREATE INDEX "chain_tokens_act" ON "chain_tokens" USING btree ("act");