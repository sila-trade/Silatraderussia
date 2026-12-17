import type { Metadata } from "next";

export const metadata: Metadata = { title: "О Sila", description: "Sila создает единую цифровую среду внешней торговли, в которой государство и бизнес работают с одними проверенными данными." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
