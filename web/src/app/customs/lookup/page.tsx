"use client";
import { Suspense } from "react";
import { Lookup } from "@/components/sila/lookup";
import { PackRow, ALL_POSTS, sharedAt } from "@/components/sila/customs";
import { useMe } from "@/lib/sila/me";

function Inner() {
  const me = useMe();
  if (!me) return null;
  return <Lookup files={sharedAt(me.st, ALL_POSTS)} Row={PackRow} examples={["10216170/231126/3012345", "PGLU6284410350", "CMAU 301877-2", "CL-2026-0871"]} />;
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
