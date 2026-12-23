import type { Metadata } from "next";

export const metadata: Metadata = { title: "Таможне", description: "Каждая поставка известна до прибытия: признаки риска и таможенные платежи под риском по каждому досье." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
