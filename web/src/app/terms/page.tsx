"use client";
import { LegalPage } from "@/components/site/legal";
import { TERMS } from "@/lib/legal";

/** The general terms and conditions of the Services (src/lib/legal.ts). */
export default function Terms() {
  return <LegalPage doc={TERMS} />;
}
