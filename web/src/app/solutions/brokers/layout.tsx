import type { Metadata } from "next";

export const metadata: Metadata = { title: "Таможенным представителям", description: "Декларация по проверенным данным, без ручного переноса со сканов." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
