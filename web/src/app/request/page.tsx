"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PartyScreen } from "@/components/sila/party-screen";

/** The request link: what the party it was sent to is asked for on its file (components/sila/party-screen). */
function Inner() {
  return <PartyScreen token={useSearchParams().get("t") ?? ""} />;
}

export default function Page() {
  return <Suspense fallback={<main className="min-h-screen bg-ice" />}><Inner /></Suspense>;
}
