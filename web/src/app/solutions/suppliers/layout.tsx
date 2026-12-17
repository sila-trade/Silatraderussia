import type { Metadata } from "next";

export const metadata: Metadata = { title: "Поставщикам и перевозчикам", description: "Инвойсы, транспортные документы и сертификаты загружаются в партию один раз, и ими пользуются все участники сделки." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
