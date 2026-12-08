-- the table comes back empty (0018_registry_watch.sql); what it held was only a cache of GLEIF's records
CREATE TABLE "registry_watch" (
	"org" text PRIMARY KEY NOT NULL,
	"lei" text NOT NULL,
	"record" jsonb NOT NULL,
	"checked_at" timestamp with time zone,
	"changed_at" timestamp with time zone,
	"error" text,
	"error_at" timestamp with time zone
);
