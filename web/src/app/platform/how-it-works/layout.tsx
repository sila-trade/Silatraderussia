import type { Metadata } from "next";

export const metadata: Metadata = { title: "Как работает Sila", description: "Одно досье поставки для всех участников сделки, от заказа до выпуска товаров." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
