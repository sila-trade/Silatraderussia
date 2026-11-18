"use client";
import { Suspense } from "react";
import { AgencyRow } from "@/components/sila/agency";
import { Lookup } from "@/components/sila/lookup";
import { agencyFiles } from "@/lib/sila/agency";
import { useMe } from "@/lib/sila/me";

function Inner() {
  const me = useMe();
  if (!me) return null;
  const files = agencyFiles(me.st, me.org);
  // examples from the agency's own files: a B/L, a container, an invoice
  const examples = [...new Set(files.flatMap((s) => [s.refs.bl, s.refs.container?.split(",")[0], s.refs.invoice]).filter((x): x is string => !!x))].slice(0, 4);
  return <Lookup files={files} Row={AgencyRow} examples={examples} />;
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
