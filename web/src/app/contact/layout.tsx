import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact", description: "Talk to the Sila team, in Russian or English." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
