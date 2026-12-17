import type { Metadata } from "next";

export const metadata: Metadata = { title: "Поставщикам и перевозчикам", description: "Инвойсы, транспортные документы и сертификаты загружаются прямо в досье покупателя." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
