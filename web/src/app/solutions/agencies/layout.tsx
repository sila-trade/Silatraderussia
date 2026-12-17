import type { Metadata } from "next";

export const metadata: Metadata = { title: "Контролирующим органам", description: "Sila для контролирующих органов: подконтрольные товары видны до прибытия. Решение остается в вашей собственной системе." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
