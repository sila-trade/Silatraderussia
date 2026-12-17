import type { Metadata } from "next";

export const metadata: Metadata = { title: "Импортерам", description: "Требования к товару известны до покупки, документы проверены до прибытия, пошлина рассчитана заранее." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
