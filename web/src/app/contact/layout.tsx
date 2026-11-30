import type { Metadata } from "next";

export const metadata: Metadata = { title: "Контакты", description: "Свяжитесь с командой Sila на русском или английском языке." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
