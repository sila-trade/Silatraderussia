CREATE SEQUENCE "public"."file_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1;--> statement-breakpoint
CREATE TABLE "audit" (
	"id" text PRIMARY KEY NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"org" text,
	"ws" text NOT NULL,
	"post" text,
	"data" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_tokens" (
	"id" text PRIMARY KEY NOT NULL,
	"purpose" text NOT NULL,
	"user_id" uuid,
	"email" text,
	"person" text,
	"data" jsonb,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_sets" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"shipment" text NOT NULL,
	"org" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blob_chunks" (
	"sha256" text NOT NULL,
	"seq" integer NOT NULL,
	"bytes" "bytea" NOT NULL,
	CONSTRAINT "blob_chunks_sha256_seq_pk" PRIMARY KEY("sha256","seq")
);
--> statement-breakpoint
CREATE TABLE "blobs" (
	"sha256" text PRIMARY KEY NOT NULL,
	"size" bigint NOT NULL,
	"mime" text NOT NULL,
	"storage" text DEFAULT 'pg' NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "commands" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"user_id" uuid,
	"person" text,
	"org" text,
	"request" text,
	"args" jsonb NOT NULL,
	"result" jsonb,
	"status" text NOT NULL,
	"changed" jsonb,
	"ms" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "docs" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"shipment" text,
	"type" text NOT NULL,
	"number" text,
	"submitted_by" text,
	"fingerprint" text,
	"supersedes" text,
	"blob" text
);
--> statement-breakpoint
CREATE TABLE "mails" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"to_org" text NOT NULL,
	"shipment" text,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mandates" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"importer" text NOT NULL,
	"broker" text NOT NULL,
	"state" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "measures" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"org" text NOT NULL,
	"hs" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"from_org" text NOT NULL,
	"to_org" text NOT NULL,
	"shipment" text,
	"at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notices" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"org" text NOT NULL,
	"ws" text NOT NULL,
	"post" text,
	"person" text,
	"at" timestamp with time zone NOT NULL,
	"read" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "orgs" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"kind" text NOT NULL,
	"country" text,
	"member" boolean DEFAULT false NOT NULL,
	"verified" text NOT NULL,
	"email" text
);
--> statement-breakpoint
CREATE TABLE "outbox" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"ref" text,
	"payload" jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "papers" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"org" text NOT NULL,
	"type" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"org" text NOT NULL,
	"email" text,
	"user_id" uuid,
	"left" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text NOT NULL,
	"window" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rate_limits_key_window_pk" PRIMARY KEY("key","window")
);
--> statement-breakpoint
CREATE TABLE "requests" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"shipment" text NOT NULL,
	"from_org" text NOT NULL,
	"to_org" text NOT NULL,
	"state" text NOT NULL,
	"token_hash" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"shipment" text NOT NULL,
	"doc" text NOT NULL,
	"state" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rules" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"active" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"person" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"idle_seconds" integer NOT NULL,
	"mfa_at" timestamp with time zone,
	"ip" text,
	"user_agent" text
);
--> statement-breakpoint
CREATE TABLE "shipments" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"importer" text NOT NULL,
	"exporter" text NOT NULL,
	"broker" text,
	"post" text NOT NULL,
	"parties" text[] NOT NULL,
	"agency_orgs" text[] NOT NULL,
	"shared" boolean DEFAULT false NOT NULL,
	"cancelled" boolean DEFAULT false NOT NULL,
	"decl_state" text NOT NULL,
	"stage" text NOT NULL,
	"eta" timestamp with time zone NOT NULL,
	"opened_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ref_tariff_lines" (
	"version" integer NOT NULL,
	"code" text NOT NULL,
	"en" text NOT NULL,
	"ar" text NOT NULL,
	"rate" double precision,
	"unit" integer NOT NULL,
	"agencies" integer[] NOT NULL,
	"prohibited" integer[] NOT NULL,
	"note" text NOT NULL,
	"decree" integer NOT NULL,
	CONSTRAINT "ref_tariff_lines_version_code_pk" PRIMARY KEY("version","code")
);
--> statement-breakpoint
CREATE TABLE "ref_tariff_versions" (
	"id" serial PRIMARY KEY NOT NULL,
	"checksum" text NOT NULL,
	"source" jsonb NOT NULL,
	"meta" jsonb NOT NULL,
	"lines" integer NOT NULL,
	"active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text,
	"email_verified_at" timestamp with time zone,
	"totp_secret" text,
	"totp_enabled_at" timestamp with time zone,
	"recovery_codes" text[],
	"failed_logins" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"last_login_at" timestamp with time zone,
	"disabled_at" timestamp with time zone,
	"lang" text DEFAULT 'en' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"org" text NOT NULL,
	"state" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "audit_at" ON "audit" USING btree ("at");--> statement-breakpoint
CREATE INDEX "audit_org" ON "audit" USING btree ("org","at");--> statement-breakpoint
CREATE INDEX "audit_post" ON "audit" USING btree ("post","at");--> statement-breakpoint
CREATE INDEX "auth_tokens_user" ON "auth_tokens" USING btree ("user_id","purpose");--> statement-breakpoint
CREATE INDEX "bank_sets_shipment" ON "bank_sets" USING btree ("shipment");--> statement-breakpoint
CREATE INDEX "commands_at" ON "commands" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "commands_org" ON "commands" USING btree ("org","created_at");--> statement-breakpoint
CREATE INDEX "docs_shipment" ON "docs" USING btree ("shipment");--> statement-breakpoint
CREATE INDEX "docs_type_number" ON "docs" USING btree ("type","number");--> statement-breakpoint
CREATE INDEX "docs_fingerprint" ON "docs" USING btree ("fingerprint");--> statement-breakpoint
CREATE INDEX "docs_blob" ON "docs" USING btree ("blob");--> statement-breakpoint
CREATE INDEX "mails_to" ON "mails" USING btree ("to_org");--> statement-breakpoint
CREATE INDEX "mails_shipment" ON "mails" USING btree ("shipment");--> statement-breakpoint
CREATE INDEX "mandates_importer" ON "mandates" USING btree ("importer");--> statement-breakpoint
CREATE INDEX "mandates_broker" ON "mandates" USING btree ("broker");--> statement-breakpoint
CREATE INDEX "measures_org" ON "measures" USING btree ("org");--> statement-breakpoint
CREATE INDEX "messages_from" ON "messages" USING btree ("from_org","at");--> statement-breakpoint
CREATE INDEX "messages_to" ON "messages" USING btree ("to_org","at");--> statement-breakpoint
CREATE INDEX "messages_shipment" ON "messages" USING btree ("shipment");--> statement-breakpoint
CREATE INDEX "notices_owner" ON "notices" USING btree ("org","ws","at");--> statement-breakpoint
CREATE INDEX "orgs_kind" ON "orgs" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "orgs_email" ON "orgs" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "outbox_pending" ON "outbox" USING btree ("status","next_at");--> statement-breakpoint
CREATE INDEX "papers_org" ON "papers" USING btree ("org");--> statement-breakpoint
CREATE INDEX "people_org" ON "people" USING btree ("org");--> statement-breakpoint
CREATE INDEX "people_user" ON "people" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "people_email" ON "people" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "requests_shipment" ON "requests" USING btree ("shipment");--> statement-breakpoint
CREATE UNIQUE INDEX "requests_token" ON "requests" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "requests_to" ON "requests" USING btree ("to_org","state");--> statement-breakpoint
CREATE INDEX "reviews_shipment" ON "reviews" USING btree ("shipment");--> statement-breakpoint
CREATE INDEX "sessions_user" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expires" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "shipments_parties" ON "shipments" USING gin ("parties");--> statement-breakpoint
CREATE INDEX "shipments_agency_orgs" ON "shipments" USING gin ("agency_orgs");--> statement-breakpoint
CREATE INDEX "shipments_post_shared" ON "shipments" USING btree ("post","shared");--> statement-breakpoint
CREATE INDEX "shipments_importer" ON "shipments" USING btree ("importer","decl_state");--> statement-breakpoint
CREATE INDEX "shipments_eta" ON "shipments" USING btree ("eta");--> statement-breakpoint
CREATE INDEX "ref_tariff_lines_agencies" ON "ref_tariff_lines" USING gin ("agencies");--> statement-breakpoint
CREATE UNIQUE INDEX "ref_tariff_versions_checksum" ON "ref_tariff_versions" USING btree ("checksum");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email" ON "users" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "verifications_org" ON "verifications" USING btree ("org");--> statement-breakpoint
CREATE INDEX "verifications_state" ON "verifications" USING btree ("state");