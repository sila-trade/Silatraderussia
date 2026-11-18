CREATE TABLE "oidc_flows" (
	"id" text PRIMARY KEY NOT NULL,
	"purpose" text NOT NULL,
	"nonce" text NOT NULL,
	"verifier" text NOT NULL,
	"return_to" text,
	"signature" text,
	"user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "kc_sid" text;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "kc_refresh" text;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "kc_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "kc_id" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "mfa_on" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "oidc_flows_expires" ON "oidc_flows" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "sessions_kc_sid" ON "sessions" USING btree ("kc_sid");--> statement-breakpoint
CREATE UNIQUE INDEX "users_kc_id" ON "users" USING btree ("kc_id");