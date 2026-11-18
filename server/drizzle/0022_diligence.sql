CREATE TABLE "diligence_runs" (
	"org" text PRIMARY KEY NOT NULL,
	"input" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"failed" text
);
