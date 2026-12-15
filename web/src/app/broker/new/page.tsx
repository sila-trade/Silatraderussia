"use client";
import { Suspense } from "react";
import { NewShipment } from "@/components/sila/new-shipment";

// /broker/new/?client=<id> : the customs representative opens a shipment for its client (ТК ЕАЭС ст. 401, 405)
export default function Page() {
  return <Suspense fallback={null}><NewShipment /></Suspense>;
}
