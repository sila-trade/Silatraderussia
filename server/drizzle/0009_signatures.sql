CREATE TABLE "passkeys" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"public_key" text NOT NULL,
	"counter" bigint DEFAULT 0 NOT NULL,
	"transports" text[] DEFAULT '{}'::text[] NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "signatures" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"session_id" text,
	"request" text,
	"person" text,
	"org" text NOT NULL,
	"title" text NOT NULL,
	"fields" jsonb NOT NULL,
	"digest" text NOT NULL,
	"nonce" text NOT NULL,
	"state" text NOT NULL,
	"method" text,
	"evidence" jsonb,
	"ip" text,
	"user_agent" text,
	"command" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"signed_at" timestamp with time zone,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "passkeys_user" ON "passkeys" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "signatures_user" ON "signatures" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "signatures_command" ON "signatures" USING btree ("command");--> statement-breakpoint
-- Evidence is kept: a signature is never deleted, its statement and evidence never change once signed, and nothing
-- changes once it was used.
CREATE OR REPLACE FUNCTION sila_signature_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'signatures are kept'; END IF;
  IF OLD.state = 'used' THEN RAISE EXCEPTION 'a used signature does not change'; END IF;
  IF NEW.digest <> OLD.digest OR NEW.nonce <> OLD.nonce OR NEW.title <> OLD.title OR NEW.fields <> OLD.fields OR NEW.org <> OLD.org OR NEW.person IS DISTINCT FROM OLD.person THEN
    RAISE EXCEPTION 'what was signed does not change';
  END IF;
  IF OLD.state = 'signed' AND (NEW.evidence IS DISTINCT FROM OLD.evidence OR NEW.method IS DISTINCT FROM OLD.method OR NEW.signed_at IS DISTINCT FROM OLD.signed_at) THEN
    RAISE EXCEPTION 'a signature does not change';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER signatures_kept BEFORE UPDATE OR DELETE ON signatures FOR EACH ROW EXECUTE FUNCTION sila_signature_guard();
