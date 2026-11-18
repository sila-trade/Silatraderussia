import type { Metadata } from "next";

export const metadata: Metadata = { title: "Shipment files", description: "Every document a shipment requires, who provides it and by when, submitted by every party into one file and checked as it arrives." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
