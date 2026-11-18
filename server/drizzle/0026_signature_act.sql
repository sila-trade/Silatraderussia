ALTER TABLE "signatures" ADD COLUMN "act" text;--> statement-breakpoint
ALTER TABLE "signatures" ADD COLUMN "act_digest" text;--> statement-breakpoint
CREATE INDEX "bank_sets_id_lower" ON "bank_sets" USING btree (lower("id"));--> statement-breakpoint
CREATE INDEX "bank_sets_pdf_sha256" ON "bank_sets" USING btree (("data"->'pdf'->>'sha256'));--> statement-breakpoint
CREATE INDEX "briefs_pdf_sha256" ON "briefs" USING btree (("data"->'pdf'->>'sha256'));--> statement-breakpoint
CREATE INDEX "docs_number_lower" ON "docs" USING btree (lower("number"));--> statement-breakpoint
CREATE INDEX "shipments_package_sha256" ON "shipments" USING btree (("data"->'declaration'->'package'->>'sha256'));--> statement-breakpoint
-- A signature is kept once signed; a statement opened and never signed is nobody's evidence and may be cleared. What
-- was signed, and the act it is for, never change.
CREATE OR REPLACE FUNCTION sila_signature_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.state = 'pending' THEN RETURN OLD; END IF;
    RAISE EXCEPTION 'signatures are kept';
  END IF;
  IF OLD.state = 'used' THEN RAISE EXCEPTION 'a used signature does not change'; END IF;
  IF NEW.digest <> OLD.digest OR NEW.nonce <> OLD.nonce OR NEW.title <> OLD.title OR NEW.fields <> OLD.fields OR NEW.org <> OLD.org OR NEW.person IS DISTINCT FROM OLD.person
     OR NEW.act IS DISTINCT FROM OLD.act OR NEW.act_digest IS DISTINCT FROM OLD.act_digest THEN
    RAISE EXCEPTION 'what was signed does not change';
  END IF;
  IF OLD.state = 'signed' AND (NEW.evidence IS DISTINCT FROM OLD.evidence OR NEW.method IS DISTINCT FROM OLD.method OR NEW.signed_at IS DISTINCT FROM OLD.signed_at) THEN
    RAISE EXCEPTION 'a signature does not change';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
-- The evidence tables refuse being emptied in one statement, as the audit does (a reset lifts this inside its own
-- transaction).
CREATE TRIGGER ledger_events_no_truncate BEFORE TRUNCATE ON "ledger_events" FOR EACH STATEMENT EXECUTE FUNCTION sila_append_only();
--> statement-breakpoint
CREATE TRIGGER ledger_batches_no_truncate BEFORE TRUNCATE ON "ledger_batches" FOR EACH STATEMENT EXECUTE FUNCTION sila_append_only();
--> statement-breakpoint
CREATE TRIGGER signatures_no_truncate BEFORE TRUNCATE ON "signatures" FOR EACH STATEMENT EXECUTE FUNCTION sila_append_only();
--> statement-breakpoint
-- The public chain never carries a file's own SHA-256 (that is the key to the file's details on Sila's verifier), only
-- SHA-256("sila:chain:doc:v1" || SHA-256(file)): what is still waiting to be published takes the derived value.
UPDATE "chain_tokens" SET "digest" = '0x' || encode(sha256(convert_to('sila:chain:doc:v1', 'UTF8') || decode(substr("digest", 3), 'hex')), 'hex')
  WHERE "act" IN (SELECT "id" FROM "chain_acts" WHERE "state" IN ('pending', 'failed'));
--> statement-breakpoint
UPDATE "chain_acts" SET "payload" = jsonb_set("payload", '{deliveries}', (
    SELECT coalesce(jsonb_agg(jsonb_set(x, '{digest}', to_jsonb('0x' || encode(sha256(convert_to('sila:chain:doc:v1', 'UTF8') || decode(substr(x->>'digest', 3), 'hex')), 'hex')))), '[]'::jsonb)
      FROM jsonb_array_elements("payload"->'deliveries') x))
  WHERE "kind" = 'delivery' AND "state" IN ('pending', 'failed') AND jsonb_typeof("payload"->'deliveries') = 'array';
--> statement-breakpoint
UPDATE "chain_acts" SET "payload" = jsonb_set("payload", '{digest}', to_jsonb('0x' || encode(sha256(convert_to('sila:chain:doc:v1', 'UTF8') || decode(substr("payload"->>'digest', 3), 'hex')), 'hex')))
  WHERE "kind" = 'title' AND "state" IN ('pending', 'failed') AND "payload" ? 'digest';
