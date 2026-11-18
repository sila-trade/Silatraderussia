import type { Metadata } from "next";

export const metadata: Metadata = { title: "For banks", description: "The documents for a letter of credit or a collection, sent to the bank from the shipment file through a secure link: every document signed by its sender and checked against the credit's terms, with the examination and the payment left to the bank." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
