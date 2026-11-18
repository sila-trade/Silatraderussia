import type { Metadata } from "next";

export const metadata: Metadata = { title: "Security and trust", description: "Trade records no one can rewrite: every document fingerprinted when signed, every action chained to the one before, and the chain anchored to a public blockchain with an independent time-stamp." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
