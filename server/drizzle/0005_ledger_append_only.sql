-- The ledger is append-only: an event, once written, changes only to be placed in a batch, once; nothing is deleted.
CREATE OR REPLACE FUNCTION sila_ledger_event_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'ledger events are append-only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF OLD.batch IS NOT NULL
     OR (NEW.seq, NEW.hash, NEW.chain, NEW.n, NEW.prev, NEW.at, NEW.cmd, NEW.body, NEW.fps)
        IS DISTINCT FROM (OLD.seq, OLD.hash, OLD.chain, OLD.n, OLD.prev, OLD.at, OLD.cmd, OLD.body, OLD.fps) THEN
    RAISE EXCEPTION 'ledger events are append-only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER ledger_events_append_only BEFORE UPDATE OR DELETE ON "ledger_events" FOR EACH ROW EXECUTE FUNCTION sila_ledger_event_guard();
--> statement-breakpoint
-- a batch's tree never changes; only its anchoring moves on
CREATE OR REPLACE FUNCTION sila_ledger_batch_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR (NEW.n, NEW.root, NEW.prev, NEW.size, NEW.first_seq, NEW.last_seq, NEW.built_at)
     IS DISTINCT FROM (OLD.n, OLD.root, OLD.prev, OLD.size, OLD.first_seq, OLD.last_seq, OLD.built_at) THEN
    RAISE EXCEPTION 'ledger batches are append-only' USING ERRCODE = 'insufficient_privilege';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER ledger_batches_append_only BEFORE UPDATE OR DELETE ON "ledger_batches" FOR EACH ROW EXECUTE FUNCTION sila_ledger_batch_guard();
