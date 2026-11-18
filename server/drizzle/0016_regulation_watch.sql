CREATE TABLE "reg_changes" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"source" text NOT NULL,
	"state" text NOT NULL,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reg_sources" (
	"id" text PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"sha256" text DEFAULT '' NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"checked_at" timestamp with time zone,
	"changed_at" timestamp with time zone,
	"error" text,
	"error_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "reg_changes_state" ON "reg_changes" USING btree ("state");