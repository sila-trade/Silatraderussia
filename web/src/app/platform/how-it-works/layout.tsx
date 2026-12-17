import type { Metadata } from "next";

export const metadata: Metadata = { title: "Как работает Sila", description: "Одна партия, все участники сделки и одни проверенные данные от заказа до выпуска товаров." };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
