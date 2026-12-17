import type { Metadata } from "next";

export const metadata: Metadata = { title: "О Sila", description: "Sila означает «связь». Цифровая экосистема внешней торговли, в которой бизнес, банки и государство работают с одними проверенными данными." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
