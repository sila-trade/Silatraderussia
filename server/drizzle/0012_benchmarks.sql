CREATE TABLE "ref_benchmarks" (
	"key" text PRIMARY KEY NOT NULL,
	"hs6" text NOT NULL,
	"origin" text NOT NULL,
	"usd_kg" double precision,
	"usd_unit" double precision,
	"unit" text,
	"years" text,
	"fetched_at" timestamp with time zone NOT NULL,
	"error" text
);
