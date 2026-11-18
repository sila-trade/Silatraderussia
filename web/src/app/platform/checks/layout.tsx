import type { Metadata } from "next";

export const metadata: Metadata = { title: "Document checks", description: "What Sila checks on each shipment file: weights, tariff codes, invoice totals, the import licence, reused invoices, the declared goods, origin, the export declaration and signed senders." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
