CREATE TABLE "reader_types" (
	"type" text PRIMARY KEY NOT NULL,
	"mode" text NOT NULL,
	"changed_by" text NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "readings" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sha256" text NOT NULL,
	"type" text NOT NULL,
	"reader" text NOT NULL,
	"reading" jsonb,
	"error" text,
	"ms" integer,
	"tokens" jsonb,
	"doc" text,
	"outcome" jsonb,
	"agreed" integer,
	"total" integer,
	"compared_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "readings_file" ON "readings" USING btree ("sha256","type","reader");--> statement-breakpoint
CREATE INDEX "readings_type" ON "readings" USING btree ("type","compared_at");