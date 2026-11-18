CREATE TABLE "dcsa_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"direction" text NOT NULL,
	"partner" text NOT NULL,
	"reference" text NOT NULL,
	"td_checksum" text,
	"body" jsonb NOT NULL,
	"state" text NOT NULL,
	"answer" jsonb,
	"doc" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "dcsa_requests_ref" ON "dcsa_requests" USING btree ("partner","kind","direction","reference");--> statement-breakpoint
CREATE INDEX "dcsa_requests_doc" ON "dcsa_requests" USING btree ("doc");