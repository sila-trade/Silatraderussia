"use client";
import { Suspense } from "react";
import { Library } from "@/components/sila/kb";

export default function Page() {
  return <Suspense fallback={null}><Library /></Suspense>;
}
