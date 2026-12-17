import type { Metadata } from "next";

export const metadata: Metadata = { title: "Конфиденциальность", description: "Как Sila обрабатывает персональные данные." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
