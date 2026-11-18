"use client";
import { LegalPage } from "@/components/site/legal";
import { PRIVACY } from "@/lib/legal";

/** How Sila collects, uses, discloses and protects personal data (src/lib/legal.ts). */
export default function Privacy() {
  return <LegalPage doc={PRIVACY} />;
}
