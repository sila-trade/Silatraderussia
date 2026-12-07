-- Sila's admin's switch on each job that reads an outside source, with who set it and when (QA RF-06)
CREATE TABLE "connection_switches" (
	"id" text PRIMARY KEY NOT NULL,
	"on" boolean NOT NULL,
	"by" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
