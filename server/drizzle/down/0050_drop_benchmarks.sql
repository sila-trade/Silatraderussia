-- The valuation prices from UN Comtrade come back as an empty table (the owner removed the comparison, 24 December 2026)
CREATE TABLE IF NOT EXISTS "ref_benchmarks" (
	"key" text PRIMARY KEY NOT NULL,
	"hs6" text NOT NULL,
	"origin" text NOT NULL,
	"usd_kg" double precision,
	"usd_unit" double precision,
	"unit" text,
	"years" text,
	"fetched_at" timestamp with time zone,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"error" text,
	"failures" integer DEFAULT 0 NOT NULL,
	"failed_since" timestamp with time zone
);
