CREATE TABLE "ref_country_risk" (
	"as_of" text PRIMARY KEY NOT NULL,
	"call_for_action" jsonb NOT NULL,
	"monitored" jsonb NOT NULL,
	"url" text NOT NULL,
	"published" text,
	"fetched_at" timestamp with time zone NOT NULL
);
