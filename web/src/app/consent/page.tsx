"use client";
import { LegalPage } from "@/components/site/legal";
import { CONSENT } from "@/lib/legal";

/** The consent to the processing of personal data, a document of its own (src/lib/legal.ts CONSENT). */
export default function Consent() {
  return <LegalPage doc={CONSENT} />;
}
