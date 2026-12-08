CREATE TABLE "mail_lang" (
	"email" text PRIMARY KEY NOT NULL,
	"lang" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
