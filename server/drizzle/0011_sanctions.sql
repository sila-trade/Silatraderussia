CREATE TABLE "sanction_entries" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"list" text NOT NULL,
	"ref" text NOT NULL,
	"kind" text NOT NULL,
	"names" text[] NOT NULL,
	"countries" text[] NOT NULL,
	"programs" text[] NOT NULL,
	"listed_on" text
);
--> statement-breakpoint
CREATE TABLE "sanction_hits" (
	"subject" text NOT NULL,
	"list" text NOT NULL,
	"ref" text NOT NULL,
	"org" text NOT NULL,
	"name" text NOT NULL,
	"listed" text NOT NULL,
	"score" double precision NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sanction_hits_subject_list_ref_pk" PRIMARY KEY("subject","list","ref")
);
--> statement-breakpoint
CREATE TABLE "sanction_lists" (
	"id" text PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"published" text DEFAULT '' NOT NULL,
	"sha256" text DEFAULT '' NOT NULL,
	"entries" integer DEFAULT 0 NOT NULL,
	"fetched_at" timestamp with time zone,
	"checked_at" timestamp with time zone,
	"error" text,
	"error_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "screened" (
	"subject" text PRIMARY KEY NOT NULL,
	"org" text NOT NULL,
	"name" text NOT NULL,
	"lists" text NOT NULL,
	"matches" integer NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "sanction_entries_list" ON "sanction_entries" USING btree ("list");--> statement-breakpoint
CREATE INDEX "sanction_hits_org" ON "sanction_hits" USING btree ("org");--> statement-breakpoint
CREATE INDEX "screened_org" ON "screened" USING btree ("org");