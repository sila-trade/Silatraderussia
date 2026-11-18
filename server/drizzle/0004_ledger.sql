CREATE TABLE "ledger_batches" (
	"n" integer PRIMARY KEY NOT NULL,
	"root" text NOT NULL,
	"prev" text NOT NULL,
	"size" integer NOT NULL,
	"first_seq" bigint NOT NULL,
	"last_seq" bigint NOT NULL,
	"built_at" timestamp with time zone DEFAULT now() NOT NULL,
	"state" text DEFAULT 'built' NOT NULL,
	"anchor" jsonb,
	"anchored_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "ledger_events" (
	"seq" bigserial PRIMARY KEY NOT NULL,
	"hash" text NOT NULL,
	"chain" text NOT NULL,
	"n" integer NOT NULL,
	"prev" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"cmd" text NOT NULL,
	"body" jsonb NOT NULL,
	"fps" text[] DEFAULT '{}'::text[] NOT NULL,
	"batch" integer,
	"leaf" integer
);
--> statement-breakpoint
CREATE TABLE "ledger_heads" (
	"chain" text PRIMARY KEY NOT NULL,
	"n" integer NOT NULL,
	"hash" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ledger_batches_state" ON "ledger_batches" USING btree ("state");--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_events_hash" ON "ledger_events" USING btree ("hash");--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_events_chain_n" ON "ledger_events" USING btree ("chain","n");--> statement-breakpoint
CREATE INDEX "ledger_events_fps" ON "ledger_events" USING gin ("fps");--> statement-breakpoint
CREATE INDEX "ledger_events_batch" ON "ledger_events" USING btree ("batch","leaf");--> statement-breakpoint
CREATE INDEX "ledger_events_unbatched" ON "ledger_events" USING btree ("seq") WHERE "ledger_events"."batch" is null;