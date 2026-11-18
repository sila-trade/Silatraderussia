"use client";
import { Suspense } from "react";
import { Library } from "@/components/sila/kb";
import { isHome } from "@/lib/sila/home";
import { useMe } from "@/lib/sila/me";

// for the importers who clear here, not their suppliers (the owner's decision, 29 October)
function Inner() {
  const me = useMe();
  if (!me || me.org.profile !== "importer" || !isHome(me.org.country)) return null;
  return <Library />;
}

export default function Page() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
