"use client";
import { Suspense } from "react";
import { NewShipment } from "@/components/sila/new-shipment";

export default function Page() {
  return <Suspense fallback={null}><NewShipment /></Suspense>;
}
