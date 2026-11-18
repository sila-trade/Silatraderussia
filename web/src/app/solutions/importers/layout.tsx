import type { Metadata } from "next";

export const metadata: Metadata = { title: "For importers", description: "All your shipment documents in one file: the documents each shipment needs, from your supplier, forwarder and broker, with anything missing or mismatched shown before the goods arrive." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
