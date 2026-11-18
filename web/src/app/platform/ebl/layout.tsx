import type { Metadata } from "next";

export const metadata: Metadata = { title: "Electronic bills of lading", description: "The electronic bill of lading in the shipment file: who holds it, each handover, and the delivery order." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
