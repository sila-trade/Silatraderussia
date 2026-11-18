import type { Metadata } from "next";

export const metadata: Metadata = { title: "About Sila", description: "Why Sila exists, and the principles behind every decision." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
