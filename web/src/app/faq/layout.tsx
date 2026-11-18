import type { Metadata } from "next";

export const metadata: Metadata = { title: "Questions and answers", description: "Answers about Sila for importers, exporters, forwarders, brokers, banks and customs." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
