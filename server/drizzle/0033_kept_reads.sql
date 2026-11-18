-- Each command's transaction, so a whole read kept for a company's desk is handed out only while no command touching it
-- was written after the read was taken (http/kept.ts). Commands written before this carry this migration's.
ALTER TABLE "commands" ADD COLUMN "xact" "xid8" DEFAULT pg_current_xact_id();