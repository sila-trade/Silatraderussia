CREATE TABLE "briefs" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"post" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "briefs_post" ON "briefs" USING btree ("post");