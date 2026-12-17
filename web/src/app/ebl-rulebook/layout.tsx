import type { Metadata } from "next";

export const metadata: Metadata = { title: "Правила электронных коносаментов", description: "Правила для электронных коносаментов, выдаваемых и передаваемых в Sila." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
