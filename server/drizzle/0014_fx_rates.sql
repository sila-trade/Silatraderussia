CREATE TABLE "ref_fx_rates" (
	"day" text NOT NULL,
	"currency" text NOT NULL,
	"kwd" double precision NOT NULL,
	"source" text NOT NULL,
	"fetched_at" timestamp with time zone NOT NULL,
	CONSTRAINT "ref_fx_rates_day_currency_pk" PRIMARY KEY("day","currency")
);
