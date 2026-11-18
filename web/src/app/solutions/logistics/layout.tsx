import type { Metadata } from "next";

export const metadata: Metadata = { title: "For forwarders and shipping agents", description: "Bills of lading, air waybills and road consignment notes in the shipment file, by sea, air and land." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
