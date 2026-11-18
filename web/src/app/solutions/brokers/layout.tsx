import type { Metadata } from "next";

export const metadata: Metadata = { title: "For customs brokers", description: "Declare faster, with every value already checked: your clients' documents in one file per shipment, cross-checked as they arrive, with a declaration sheet ready to key in." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
