CREATE TABLE "billing_ledger" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"org" text NOT NULL,
	"kind" text NOT NULL,
	"rub" integer NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"shipment" text,
	"invoice" text
);
--> statement-breakpoint
CREATE INDEX "billing_ledger_org" ON "billing_ledger" USING btree ("org","at");--> statement-breakpoint
CREATE UNIQUE INDEX "billing_ledger_charge" ON "billing_ledger" USING btree ("shipment") WHERE kind = 'charge';--> statement-breakpoint
CREATE UNIQUE INDEX "billing_ledger_topup" ON "billing_ledger" USING btree ("invoice") WHERE kind = 'topup';