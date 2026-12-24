import type { Metadata } from "next";

export const metadata: Metadata = { title: "Условия", description: "Условия использования Sila." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
