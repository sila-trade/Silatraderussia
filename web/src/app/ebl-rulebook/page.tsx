"use client";
import { LegalPage } from "@/components/site/legal";
import { EBL_RULEBOOK } from "@/lib/legal-ebl";

/** Sila's eBL Rulebook, which every company accepts before its first act on an eBL (src/lib/legal-ebl.ts). */
export default function EblRulebook() {
  return <LegalPage doc={EBL_RULEBOOK} />;
}
