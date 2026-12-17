import type { Metadata } from "next";

export const metadata: Metadata = { title: "Поставщикам и перевозчикам", description: "Документы загружаются прямо в досье покупателя и проверяются при отправке, а не на границе." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
