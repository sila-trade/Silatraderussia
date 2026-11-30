import type { Metadata } from "next";

export const metadata: Metadata = { title: "О Sila", description: "Зачем существует Sila и на каких принципах основано каждое решение." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
