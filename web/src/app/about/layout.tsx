import type { Metadata } from "next";

export const metadata: Metadata = { title: "О Sila", description: "Sila создает экосистему внешней торговли и таможни, в которой все участники сделки работают с одними проверенными данными." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
