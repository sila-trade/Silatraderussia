CREATE TABLE "chain_keys" (
	"signer" text PRIMARY KEY NOT NULL,
	"org" text NOT NULL,
	"person" text NOT NULL,
	"state" text DEFAULT 'new' NOT NULL,
	"tx" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "chain_keys_state" ON "chain_keys" USING btree ("state");--> statement-breakpoint
CREATE INDEX "chain_keys_person" ON "chain_keys" USING btree ("person");