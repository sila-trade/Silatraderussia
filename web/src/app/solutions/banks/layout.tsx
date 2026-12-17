import type { Metadata } from "next";

export const metadata: Metadata = { title: "Банкам", description: "Аккредитивы и инкассо по проверенному комплекту документов. Проверка документов и платеж остаются за банком." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
