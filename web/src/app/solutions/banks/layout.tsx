import type { Metadata } from "next";

export const metadata: Metadata = { title: "Банкам", description: "Документы по аккредитивам и инкассо из досье поставки, и каждый платеж за импорт подтвержден ввозом." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
