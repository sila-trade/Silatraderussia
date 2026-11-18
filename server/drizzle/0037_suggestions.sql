CREATE TABLE "suggestions" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"text" text NOT NULL,
	"page" text NOT NULL,
	"lang" text NOT NULL,
	"org" text NOT NULL,
	"person" text,
	"via_link" boolean DEFAULT false NOT NULL,
	"file" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"handled_at" timestamp with time zone,
	"handled_by" text
);
--> statement-breakpoint
CREATE INDEX "suggestions_at" ON "suggestions" USING btree ("at");