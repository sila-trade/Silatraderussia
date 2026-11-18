"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BlScreen } from "@/components/sila/bl-screen";

/** The bill of lading's page for its issuer, on its request link (components/sila/bl-screen). */
function Inner() {
  return <BlScreen token={useSearchParams().get("t") ?? ""} />;
}

export default function Page() {
  return <Suspense fallback={<main className="min-h-screen bg-ice" />}><Inner /></Suspense>;
}
