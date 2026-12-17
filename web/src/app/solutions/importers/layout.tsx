import type { Metadata } from "next";

export const metadata: Metadata = { title: "Импортерам", description: "Документы партии собраны и проверены до прибытия товаров." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
